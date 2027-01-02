var SPREADSHEET_ID = "1B2yBEui-_-ZxQKHq_7DFij6vttaSXAjueYS9sMFSAcI";
var UDHAAR_SHEET_NAME = "Udhaar_Khata";

var MONTH_NAMES_FULL = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

function getTargetSpreadsheet_() {
  if (!cb83Account_) throw new Error("Authentication required");
  return SpreadsheetApp.openById(cb83Account_.book);
}

function doGet(e) {
  cb83Account_=null;
  var params = (e && e.parameter) ? e.parameter : {};
  var action = String(params.action || "").trim();
  var bridged = handleBridgeRequest_(e);
  if (bridged) return bridged;
  return HtmlService.createHtmlOutputFromFile("Index")
    .setTitle("My Cashbook — Smart Money & Udhaar Ledger")
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function monthKeyToTabName_(monthKey) {
  var tz = Session.getScriptTimeZone() || "Asia/Kolkata";
  var mk = String(monthKey || Utilities.formatDate(new Date(), tz, "yyyy-MM")).trim();
  var parts = mk.split("-");
  if (parts.length >= 2) {
    var yr = parts[0];
    var mIdx = parseInt(parts[1], 10) - 1;
    if (mIdx >= 0 && mIdx < 12) {
      return MONTH_NAMES_FULL[mIdx] + "-" + yr;
    }
  }
  return mk;
}

function getPreviousMonthKey_(monthKey) {
  var parts = String(monthKey || "").split("-");
  if (parts.length < 2) return "";
  var y = parseInt(parts[0], 10);
  var m = parseInt(parts[1], 10) - 1;
  var prevDate = new Date(y, m - 1, 1);
  return prevDate.getFullYear() + "-" + String(prevDate.getMonth() + 1).padStart(2, "0");
}

function getNextMonthKey_(monthKey) {
  var parts = String(monthKey || "").split("-");
  if (parts.length < 2) return "";
  var y = parseInt(parts[0], 10);
  var m = parseInt(parts[1], 10) - 1;
  var nextDate = new Date(y, m + 1, 1);
  return nextDate.getFullYear() + "-" + String(nextDate.getMonth() + 1).padStart(2, "0");
}

function parseMoney_(val) {
  if (typeof val === "number") return isNaN(val) ? 0 : val;
  var cleaned = String(val || "0").replace(/[^0-9.-]/g, "");
  var num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

// Currency balances use integer paise (two decimal places).
function cb97Money_(value) {
  var n=Number(value);
  if(!Number.isFinite(n)) return 0;
  return (n<0?-1:1)*Math.round((Math.abs(n)+Number.EPSILON)*100)/100;
}
function v102Paise_(value){return Math.round(cb97Money_(parseMoney_(value))*100);}
function findHeaderRow_(sh) {
  var maxScan = Math.min(sh.getLastRow(), 10);
  if (maxScan < 1) return 5;
  var topVals = sh.getRange(1, 1, maxScan, Math.max(1, Math.min(sh.getLastColumn(), 8))).getValues();
  for (var r = 0; r < topVals.length; r++) {
    var rowJoined = topVals[r].join(" ").toLowerCase();
    if (rowJoined.indexOf("description") !== -1 && (rowJoined.indexOf("credit") !== -1 || rowJoined.indexOf("debit") !== -1)) {
      return r + 1;
    }
  }
  return 5;
}

/**
 * Finds November-2026 (or any November tab) to use as the exact visual design template
 */
function findNovemberTemplateSheet_(ss) {
  var exactNov = ss.getSheetByName("November-2026");
  if (exactNov) return exactNov;

  var sheets = ss.getSheets();
  for (var i = 0; i < sheets.length; i++) {
    var name = sheets[i].getName();
    if (name !== UDHAAR_SHEET_NAME && name.toLowerCase().indexOf("nov") !== -1) {
      return sheets[i];
    }
  }
  for (var j = 0; j < sheets.length; j++) {
    var n = sheets[j].getName();
    if (n !== UDHAAR_SHEET_NAME && /^[A-Za-z]+-\d{4}$/.test(n)) {
      return sheets[j];
    }
  }
  return null;
}

function getMonthClosingBalance_(ss, monthKey) {
  var tabName = monthKeyToTabName_(monthKey);
  var sh = ss.getSheetByName(tabName);
  if (!sh) return 0;
  var headerRow = findHeaderRow_(sh);
  var dataStart = headerRow + 1;
  var lastRow = sh.getLastRow();
  if (lastRow < dataStart) return 0;
  var rows = sh.getRange(dataStart, 1, lastRow - dataStart + 1, Math.max(sh.getLastColumn(), 6)).getValues();
  var bal = 0;
  for (var i = 0; i < rows.length; i++) {
    var desc = String(rows[i][2] || "").trim();
    var cr = parseMoney_(rows[i][3]);
    var dr = parseMoney_(rows[i][4]);
    if (!desc && cr === 0 && dr === 0) continue;
    bal += (cr - dr);
  }
  return bal;
}

function getOrCreateMonthSheet_(ss, monthKey) {
  var tabName = monthKeyToTabName_(monthKey);
  var sh = ss.getSheetByName(tabName);
  if (sh) return sh;

  var allSh = ss.getSheets();
  for (var k = allSh.length - 1; k >= 0; k--) {
    var nm = allSh[k].getName();
    if (nm.indexOf("Copy of " + tabName) === 0 || nm.indexOf(tabName + "_conflict") === 0) {
      try { ss.deleteSheet(allSh[k]); } catch (eDel) {}
    }
  }

  var templateSh = findNovemberTemplateSheet_(ss);
  var headerRow = 5;

  if (templateSh) {
    sh = templateSh.copyTo(ss);
    sh.setName(tabName);
    headerRow = findHeaderRow_(sh);

    // Update top banner title with the new month-year name while keeping exact November-2026 styling
    sh.getRange("A1").setValue("MY CASHBOOK — FINANCIAL LEDGER & PERFORMANCE (" + tabName.toUpperCase() + ")");

    // Clear old entries below header row (row 6 onwards) while preserving formatting
    var maxRows = sh.getMaxRows();
    var maxCols = Math.max(sh.getLastColumn(), 8);
    if (maxRows > headerRow) {
      sh.getRange(headerRow + 1, 1, maxRows - headerRow, maxCols).clearContent();
    }
    if (headerRow === 5) {
      sh.getRange("A3").setValue(0);
      sh.getRange("C3").setValue(0);
      sh.getRange("E3").setValue(0);
      sh.getRange("G3").setValue(0);
    }
  } else {
    sh = ss.insertSheet(tabName);
    sh.getRange("A1:H1").merge().setValue("MY CASHBOOK — FINANCIAL LEDGER & PERFORMANCE (" + tabName.toUpperCase() + ")")
      .setBackground("#062873").setFontColor("#ffffff").setFontWeight("bold").setFontSize(12).setHorizontalAlignment("center");
    sh.getRange("A2:B2").merge().setValue("TOTAL CREDIT (+)").setHorizontalAlignment("center");
    sh.getRange("C2:D2").merge().setValue("TOTAL DEBIT (-)").setHorizontalAlignment("center");
    sh.getRange("E2:F2").merge().setValue("CASH BALANCE").setHorizontalAlignment("center");
    sh.getRange("G2:H2").merge().setValue("TOTAL ENTRIES").setHorizontalAlignment("center");
    sh.getRange("A2:H3").setBackground("#eef4fc").setFontWeight("bold");
    sh.getRange("A3:B3").merge().setNumberFormat("₹#,##0.00").setHorizontalAlignment("center").setFontColor("#15803d").setFontSize(12);
    sh.getRange("C3:D3").merge().setNumberFormat("₹#,##0.00").setHorizontalAlignment("center").setFontColor("#dc2626").setFontSize(12);
    sh.getRange("E3:F3").merge().setNumberFormat("₹#,##0.00").setHorizontalAlignment("center").setFontColor("#0b49b8").setFontSize(12);
    sh.getRange("G3:H3").merge().setHorizontalAlignment("center").setFontSize(12);

    sh.getRange(5, 1, 1, 8).setValues([[
      "S.NO.", "Date", "Description", "Credit (+)", "Debit (-)", "Cash Balance", "Category", "Type"
    ]]).setBackground("#0b2349").setFontColor("#ffffff").setFontWeight("bold").setHorizontalAlignment("center");
    sh.setFrozenRows(5);
  }

  cscStyle_(sh, false);
  var prevKey = getPreviousMonthKey_(monthKey);
  var prevTabName = monthKeyToTabName_(prevKey);
  var prevClosing = getMonthClosingBalance_(ss, prevKey);
  if (prevClosing !== 0) {
    var firstDayDate = new Date(monthKey + "-01T00:00:00");
    if (isNaN(firstDayDate.getTime())) firstDayDate = new Date();
    var firstDataRow = headerRow + 1;
    sh.getRange(firstDataRow, 1, 1, 8).setValues([[
      1,
      firstDayDate,
      "Opening Balance (Carried from " + prevTabName + ")",
      prevClosing > 0 ? prevClosing : 0,
      prevClosing < 0 ? Math.abs(prevClosing) : 0,
      prevClosing,
      "Opening Balance",
      "🔄 CARRY FWD"
    ]]);
    recalculateMonthSheet_(sh, headerRow);
  }
  return sh;
}

function ensureNextMonthTabIfDue_() {
  try {
    var ss = getTargetSpreadsheet_();
    var tz = Session.getScriptTimeZone() || "Asia/Kolkata";
    var now = new Date();
    var curMonthKey = Utilities.formatDate(now, tz, "yyyy-MM");
    var tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    var isLastDayOfMonth = tomorrow.getMonth() !== now.getMonth();

    getOrCreateMonthSheet_(ss, curMonthKey);
    if (isLastDayOfMonth) {
      getOrCreateMonthSheet_(ss, getNextMonthKey_(curMonthKey));
    }
    ensureUdhaarSheet_(ss);
  } catch (err) {}
}

function parseDateTimeInput_(rawStr, zone) {
  var tz = zone || getTargetSpreadsheet_().getSpreadsheetTimeZone() || "Asia/Kolkata";
  if (rawStr instanceof Date) rawStr = Utilities.formatDate(rawStr, tz, "yyyy-MM-dd HH:mm:ss");
  var fallback = new Date();
  if (!rawStr) {
    return {
      dateObj: fallback,
      displayStr: Utilities.formatDate(fallback, tz, "dd/MM/yyyy hh:mm a"),
      isoLocal: Utilities.formatDate(fallback, tz, "yyyy-MM-dd'T'HH:mm")
    };
  }
  var s = String(rawStr).trim();

  // Case 1: ISO local "YYYY-MM-DDTHH:mm" or "YYYY-MM-DD HH:mm(:ss)"
  var mIsoDt = s.match(/^(\d{4})-(\d{2})-(\d{2})[T\s](\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (mIsoDt) {
    var hr = parseInt(mIsoDt[4], 10);
    var mi = parseInt(mIsoDt[5], 10);
    var se = parseInt(mIsoDt[6] || "0", 10);
    // Construct in script timezone via formatted/offset-safe date
    var dt = Utilities.parseDate(mIsoDt[1]+"-"+mIsoDt[2]+"-"+mIsoDt[3]+" "+String(hr).padStart(2,"0")+":"+String(mi).padStart(2,"0")+":"+String(se).padStart(2,"0"), tz, "yyyy-MM-dd HH:mm:ss");
    var isoLocalOut = mIsoDt[1] + "-" + mIsoDt[2] + "-" + mIsoDt[3] + "T" +
      String(hr).padStart(2, "0") + ":" + String(mi).padStart(2, "0");
    var ampm = hr >= 12 ? "PM" : "AM";
    var hr12 = hr % 12 || 12;
    var dispOut = mIsoDt[3] + "/" + mIsoDt[2] + "/" + mIsoDt[1] + " " +
      String(hr12).padStart(2, "0") + ":" + String(mi).padStart(2, "0") + " " + ampm;
    return { dateObj: dt, displayStr: dispOut, isoLocal: isoLocalOut };
  }

  // Case 2: Display format "DD/MM/YYYY hh:mm AM/PM" or "DD/MM/YYYY HH:mm"
  var mDisp = s.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})(?:\s+(\d{1,2}):(\d{2})(?:\s*(AM|PM|am|pm))?)?/);
  if (mDisp) {
    var dDay = String(mDisp[1]).padStart(2, "0");
    var dMon = String(mDisp[2]).padStart(2, "0");
    var dYr = mDisp[3];
    var hVal = parseInt(mDisp[4] || "0", 10);
    var minVal = String(mDisp[5] || "00").padStart(2, "0");
    var mer = (mDisp[6] || "").toUpperCase();
    if (mer === "PM" && hVal < 12) hVal += 12;
    if (mer === "AM" && hVal === 12) hVal = 0;
    var dt2 = Utilities.parseDate(dYr+"-"+dMon+"-"+dDay+" "+String(hVal).padStart(2,"0")+":"+minVal, tz, "yyyy-MM-dd HH:mm");
    var iso2 = dYr + "-" + dMon + "-" + dDay + "T" + String(hVal).padStart(2, "0") + ":" + minVal;
    var ampm2 = hVal >= 12 ? "PM" : "AM";
    var hr12_2 = hVal % 12 || 12;
    var disp2 = dDay + "/" + dMon + "/" + dYr + " " + String(hr12_2).padStart(2, "0") + ":" + minVal + " " + ampm2;
    return { dateObj: dt2, displayStr: disp2, isoLocal: iso2 };
  }

  // Case 3: Date object or fallback string
  var dt3 = new Date(s);
  if (isNaN(dt3.getTime())) dt3 = fallback;
  return {
    dateObj: dt3,
    displayStr: Utilities.formatDate(dt3, tz, "dd/MM/yyyy hh:mm a"),
    isoLocal: Utilities.formatDate(dt3, tz, "yyyy-MM-dd'T'HH:mm")
  };
}

function ensureUdhaarSheet_(ss) {
  var sh = ss.getSheetByName(UDHAAR_SHEET_NAME);
  var tz = Session.getScriptTimeZone() || "Asia/Kolkata";
  if (!sh) {
    sh = ss.insertSheet(UDHAAR_SHEET_NAME);
  }

  var r5 = sh.getRange(5, 1, 1, 9).getValues()[0];
  var isV2Style = String(r5[4] || "").toLowerCase().indexOf("lena") !== -1 &&
                  String(r5[7] || "").toLowerCase().indexOf("settled") !== -1;

  if (isV2Style) return sh; // Existing schema: no formatting or writes on reads.

  if (!isV2Style && sh.getLastRow() >= 1) {
    var migrated = [];
    var startScan = 1;
    var r1a = String(sh.getRange(1, 1).getValue() || "").toLowerCase();
    var r5a = String(r5[0] || "").toLowerCase();
    if (r5a.indexOf("s.no") !== -1 || String(r5[2] || "").toLowerCase().indexOf("party") !== -1) {
      startScan = 6;
    } else if (r1a === "id" || r1a.indexOf("s.no") !== -1) {
      startScan = 2;
    }

    if (sh.getLastRow() >= startScan) {
      var raw = sh.getRange(startScan, 1, sh.getLastRow() - startScan + 1, Math.min(sh.getLastColumn(), 9)).getValues();
      for (var i = 0; i < raw.length; i++) {
        var row = raw[i];
        var party = String(row[2] || "").trim();
        var col4Num = parseMoney_(row[4]);
        var col5Num = parseMoney_(row[5]);
        if (!party && col4Num === 0 && col5Num === 0) continue;

        var rawCol0 = String(row[0] || "").trim();
        var rawCol8 = String(row[8] || "").trim();
        var idVal = rawCol0.indexOf("UDH-") === 0 ? rawCol0 : (rawCol8.indexOf("UDH-") === 0 ? rawCol8 : ("UDH-" + (Date.now() + i)));

        var dtParsed = parseDateTimeInput_(row[1], ss.getSpreadsheetTimeZone());
        var typeLow = String(row[3] || "").trim().toLowerCase();
        var isDena = false;
        var amtVal = 0;
        var noteVal = "";
        var statusVal = "⏳ PENDING";
        var settledDtVal = "";

        if (String(r5[4] || "").toLowerCase().indexOf("lena") !== -1) {
          noteVal = String(row[3] || "").trim();
          isDena = col5Num > 0 && col4Num === 0;
          amtVal = isDena ? col5Num : col4Num;
          var stLow = String(row[6] || "").trim().toLowerCase();
          if (stLow.indexOf("settled") !== -1) {
            statusVal = "✅ SETTLED";
            settledDtVal = String(row[7] || "");
          }
        } else {
          isDena = (typeLow === "taken" || typeLow === "dena");
          amtVal = col4Num;
          noteVal = String(row[5] || "").trim();
          var sLow = String(row[6] || "").trim().toLowerCase();
          if (row[6] === true || sLow.indexOf("settled") !== -1 || sLow === "true" || sLow === "yes") {
            statusVal = "✅ SETTLED";
            settledDtVal = String(row[7] || "");
          }
        }

        migrated.push([
          migrated.length + 1,
          dtParsed.displayStr,
          party,
          noteVal,
          isDena ? 0 : amtVal,
          isDena ? amtVal : 0,
          statusVal,
          settledDtVal,
          idVal
        ]);
      }
    }
    sh.clear();
    if (migrated.length > 0) {
      sh.getRange(6, 1, migrated.length, 9).setValues(migrated);
    }
  }

  sh.getRange("A1:I1").merge()
    .setValue("MY CASHBOOK — UDHAAR KHATA LEDGER & PERFORMANCE (UDHAAR_KHATA)")
    .setBackground("#062873").setFontColor("#ffffff").setFontWeight("bold").setFontSize(12)
    .setHorizontalAlignment("center").setVerticalAlignment("middle");
  sh.setRowHeight(1, 36);

  sh.getRange("A2:B2").merge().setValue("LENA HAI / GIVEN (+)").setHorizontalAlignment("center").setVerticalAlignment("middle");
  sh.getRange("C2:D2").merge().setValue("DENA HAI / TAKEN (-)").setHorizontalAlignment("center").setVerticalAlignment("middle");
  sh.getRange("E2:G2").merge().setValue("NET PENDING UDHAAR").setHorizontalAlignment("center").setVerticalAlignment("middle");
  sh.getRange("H2:I2").merge().setValue("TOTAL ENTRIES").setHorizontalAlignment("center").setVerticalAlignment("middle");
  sh.getRange("A2:I2").setBackground("#dbeafe").setFontColor("#0b2349").setFontWeight("bold").setFontSize(10);
  sh.setRowHeight(2, 24);

  sh.getRange("A3:B3").merge().setNumberFormat("₹#,##0.00").setHorizontalAlignment("center").setVerticalAlignment("middle")
    .setFontColor("#15803d").setFontWeight("bold").setFontSize(13).setBackground("#effdf5");
  sh.getRange("C3:D3").merge().setNumberFormat("₹#,##0.00").setHorizontalAlignment("center").setVerticalAlignment("middle")
    .setFontColor("#dc2626").setFontWeight("bold").setFontSize(13).setBackground("#fff1f2");
  sh.getRange("E3:G3").merge().setNumberFormat("₹#,##0.00").setHorizontalAlignment("center").setVerticalAlignment("middle")
    .setFontColor("#0b49b8").setFontWeight("bold").setFontSize(13).setBackground("#eff6ff");
  sh.getRange("H3:I3").merge().setHorizontalAlignment("center").setVerticalAlignment("middle")
    .setFontColor("#0f172a").setFontWeight("bold").setFontSize(13).setBackground("#f1f5f9");
  sh.setRowHeight(3, 32);
  sh.getRange("A2:I3").setBorder(true, true, true, true, true, true, "#cbd5e1", SpreadsheetApp.BorderStyle.SOLID);

  sh.getRange(5, 1, 1, 9).setValues([[
    "S.NO.", "Date & Time", "Party Name", "Note / Description", "Lena Hai (+)", "Dena Hai (-)", "Status", "Settled / Recovered Date & Time", "Entry ID"
  ]]).setBackground("#0b2349").setFontColor("#ffffff").setFontWeight("bold").setFontSize(10)
    .setHorizontalAlignment("center").setVerticalAlignment("middle");
  sh.setRowHeight(5, 30);

  sh.setFrozenRows(5);
  sh.setColumnWidth(1, 68);
  sh.setColumnWidth(2, 155);
  sh.setColumnWidth(3, 175);
  sh.setColumnWidth(4, 210);
  sh.setColumnWidth(5, 130);
  sh.setColumnWidth(6, 130);
  sh.setColumnWidth(7, 125);
  sh.setColumnWidth(8, 165);
  sh.setColumnWidth(9, 175);

  formatUdhaarSheetRows_(sh);
  cscStyle_(sh, true);
  return sh;
}

function formatUdhaarSheetRows_(sh, changedRow, snapshot118) {
  var n = snapshot118?snapshot118.length:sh.getLastRow() - 5, lena = 0, dena = 0, count = 0;
  if (n > 0) {
    var range = snapshot118?null:sh.getRange(6, 1, n, 9), rows = snapshot118||range.getValues();
    var single118=changedRow && changedRow >= 6 && changedRow < 6+n;
    var serial = [], amounts = [], backgrounds = [], colors = [], weights = [];
    rows.forEach(function(r, i) {
      var a = parseMoney_(r[4]), b = parseMoney_(r[5]);
      var valid = !!String(r[2] || "").trim() || a !== 0 || b !== 0;
      var settled = String(r[6] || "").toLowerCase().indexOf("settled") !== -1;
      if (valid) { count++; if (!settled) { lena += v102Paise_(a); dena += v102Paise_(b); } }
      if(single118 && i!==changedRow-6)return;
      serial.push([valid ? count : r[0]]);
      amounts.push(valid ? [a,b,settled ? "✅ SETTLED" : "⏳ PENDING"] : [r[4],r[5],r[6]]);
      backgrounds.push(Array(9).fill(settled ? "#f1f5f9" : (i % 2 ? "#f8fafc" : "#ffffff")));
      colors.push(["#334155","#334155","#0f172a","#1e293b",a>0?"#15803d":"#94a3b8",b>0?"#dc2626":"#94a3b8",settled?"#475569":"#b45309",settled?"#15803d":"#64748b","#64748b"]);
      weights.push(["bold","normal","bold","normal",a>0?"bold":"normal",b>0?"bold":"normal","bold",settled?"bold":"normal","normal"]);
    });
    if (single118) {
      var j = 0;
      sh.getRange(changedRow,1).setValue(serial[j][0]).setHorizontalAlignment("center");
      sh.getRange(changedRow,5,1,3).setValues([amounts[j]]);
      sh.getRange(changedRow,1,1,9).setBackgrounds([backgrounds[j]]).setFontColors([colors[j]]).setFontWeights([weights[j]]).setVerticalAlignment("middle");
      sh.getRange(changedRow,5,1,2).setNumberFormat("₹#,##0.00");
      sh.setRowHeight(changedRow,26);
    } else {
    sh.getRange(6,1,n,1).setValues(serial).setHorizontalAlignment("center");
    sh.getRange(6,5,n,3).setValues(amounts);
    range.setBackgrounds(backgrounds).setFontColors(colors).setFontWeights(weights).setVerticalAlignment("middle").setBorder(true,true,true,true,true,true,"#e2e8f0",SpreadsheetApp.BorderStyle.SOLID);
    sh.setRowHeights(6,n,26);
    sh.getRange(6,5,n,2).setNumberFormat("₹#,##0.00").setHorizontalAlignment("right");
    sh.getRange(6,2,n,1).setHorizontalAlignment("center");
    sh.getRange(6,7,n,2).setHorizontalAlignment("center");
    sh.getRange(6,9,n,1).setFontSize(9);
    }
  }
  sh.getRange("A3").setValue(lena/100);
  sh.getRange("C3").setValue(dena/100);
  sh.getRange("E3").setValue((lena-dena)/100);
  sh.getRange("H3").setValue(count);
}

function syncUdhaarSettlementToCashbook_(ss, udhaarId, party, note, typeCode, amount, isSettled, settledDateObj) {
  var tz = ss.getSpreadsheetTimeZone() || "Asia/Kolkata";
  var dtObj = settledDateObj && !isNaN(settledDateObj.getTime()) ? settledDateObj : new Date();
  var monthKey = Utilities.formatDate(dtObj, tz, "yyyy-MM");
  var tagMarker = "[UDH_SETTLE:" + udhaarId + "]";
  // Locate the exact settlement ID across existing monthly ledgers, not a parsed date.
  ss.getSheets().forEach(function(tab) {
    if (!/^(January|February|March|April|May|June|July|August|September|October|November|December)-\d{4}$/i.test(tab.getName())) return;
    var h = findHeaderRow_(tab), last = tab.getLastRow(), changed = false;
    if (last <= h) return;
    var rows = tab.getRange(h+1, 3, last-h, 1).getValues();
    for (var i=rows.length-1;i>=0;i--) {
      if (String(rows[i][0] || "").indexOf(tagMarker) !== -1) { tab.deleteRow(h+1+i); changed=true; }
    }
    if (changed) {
      recalculateMonthSheet_(tab,h);
      var parts=tab.getName().split("-");
      var mi=MONTH_NAMES_FULL.indexOf(parts[0]);
      if(mi>=0) cbCacheBustAll_(parts[1]+"-"+("0"+(mi+1)).slice(-2));
    }
  });
  if (!isSettled) return;
  var sh = getOrCreateMonthSheet_(ss, monthKey);
  var headerRow = findHeaderRow_(sh);

  if (isSettled && amount > 0) {
    var isLena = (typeCode === "LENA");
    var cr = isLena ? amount : 0;
    var dr = isLena ? 0 : amount;
    var desc = "Udhaar Settled (" + (isLena ? "Received from " : "Paid to ") + party + (note ? " - " + note : "") + ") " + tagMarker;
    var typeTag = isLena ? "📈 CREDIT" : "📉 DEBIT";
    var nextRow = Math.max(headerRow + 1, sh.getLastRow() + 1);
    var nextSerial = nextRow - headerRow;
    sh.getRange(nextRow, 1, 1, 8).setValues([[nextSerial, dtObj, desc, cr, dr, 0, "Udhaar Settlement", typeTag]]);
  }

  recalculateMonthSheet_(sh, headerRow);
  try {
    if (typeof cbCacheBustAll_ === "function") cbCacheBustAll_(monthKey);
  } catch (eCache) {}
}

function normalizeRawDate_(val, tz) {
  tz = tz || Session.getScriptTimeZone() || "Asia/Kolkata";
  if (!val) return Utilities.formatDate(new Date(), tz, "yyyy-MM-dd");
  if (Object.prototype.toString.call(val) === "[object Date]" && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, tz, "yyyy-MM-dd");
  }
  var s = String(val).trim();
  var mIso = s.match(/^(\d{4}-\d{2}-\d{2})/);
  if (mIso) return mIso[1];
  var mDmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (mDmy) {
    var dd = mDmy[1].length === 1 ? "0" + mDmy[1] : mDmy[1];
    var mm = mDmy[2].length === 1 ? "0" + mDmy[2] : mDmy[2];
    return mDmy[3] + "-" + mm + "-" + dd;
  }
  var parsed = new Date(s);
  if (!isNaN(parsed.getTime())) {
    return Utilities.formatDate(parsed, tz, "yyyy-MM-dd");
  }
  return Utilities.formatDate(new Date(), tz, "yyyy-MM-dd");
}

function formatDisplayDate_(val, tz) {
  tz = tz || Session.getScriptTimeZone() || "Asia/Kolkata";
  if (Object.prototype.toString.call(val) === "[object Date]" && !isNaN(val.getTime())) {
    var hhmm = Utilities.formatDate(val, tz, "HH:mm");
    if (hhmm === "00:00") return Utilities.formatDate(val, tz, "dd/MM/yyyy");
    return Utilities.formatDate(val, tz, "dd/MM/yyyy hh:mm a");
  }
  var s = String(val || "").trim();
  var mIso = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:\s+(\d{1,2}):(\d{2}))?/);
  if (mIso) {
    var base = mIso[3] + "/" + mIso[2] + "/" + mIso[1];
    if (mIso[4] && !(mIso[4] === "0" && mIso[5] === "00") && !(mIso[4] === "00" && mIso[5] === "00")) {
      return base + " " + mIso[4] + ":" + mIso[5];
    }
    return base;
  }
  return s;
}

function recalculateMonthSheet_(sh, headerRow) {
  var lastRow = sh.getLastRow();
  var dataStart = headerRow + 1;
  if (lastRow < dataStart) {
    if (headerRow === 5) {
      sh.getRange("A3:G3").setValues([[0, "", 0, "", 0, "", 0]]);
    }
    return;
  }
  var numRows = lastRow - dataStart + 1;
  var numCols = 6;
  var rows = sh.getRange(dataStart, 1, numRows, numCols).getValues();
  var running = 0;
  var totCr = 0;
  var totDr = 0;
  var validCount = 0;
  var snoCol = [];
  var balCol = [];

  for (var i = 0; i < rows.length; i++) {
    var desc = String(rows[i][2] || "").trim();
    var cr = parseMoney_(rows[i][3]);
    var dr = parseMoney_(rows[i][4]);
    if (!desc && cr === 0 && dr === 0) {
      snoCol.push([rows[i][0] || ""]);
      balCol.push([rows[i][5] || 0]);
      continue;
    }
    validCount++;
    running += v102Paise_(cr)-v102Paise_(dr);
    totCr += v102Paise_(cr);
    totDr += v102Paise_(dr);
    snoCol.push([validCount]);
    balCol.push([running/100]);
  }

  if (numRows > 0) {
    sh.getRange(dataStart, 1, numRows, 1).setValues(snoCol);
    sh.getRange(dataStart, 6, numRows, 1).setValues(balCol);
  }

  if (headerRow === 5) {
    sh.getRange("A3:G3").setValues([[totCr/100, "", totDr/100, "", running/100, "", validCount]]);
  }
}


function getDashboardDataUncached_(monthKey,snapshot) {
  try {
    var ss = snapshot?null:getTargetSpreadsheet_();
    var tz = snapshot?snapshot.tz:ss.getSpreadsheetTimeZone() || "Asia/Kolkata";
    var targetMonth = String(monthKey || Utilities.formatDate(new Date(), tz, "yyyy-MM")).trim();
    var tabName = monthKeyToTabName_(targetMonth);
    var sh = snapshot?null:ss.getSheetByName(tabName);

    if (!sh&&!snapshot) {
      return {
        ok: true,
        month: targetMonth,
        sheetName: tabName,
        totalCredit: 0,
        totalDebit: 0,
        totalBalance: 0,
        categoryTotals: {},
        dailyTrend: {},
        entries: []
      };
    }

    var headerRow = snapshot?snapshot.header:findHeaderRow_(sh);
    var dataStart = headerRow + 1;
    var lastRow = snapshot?headerRow+snapshot.values.length:sh.getLastRow();
    if (lastRow < dataStart) {
      return {
        ok: true,
        month: targetMonth,
        sheetName: tabName,
        totalCredit: 0,
        totalDebit: 0,
        totalBalance: 0,
        categoryTotals: {},
        dailyTrend: {},
        entries: []
      };
    }

    var numCols = snapshot?9:Math.min(9,sh.getMaxColumns()); // Include stable sync marker for Smart review.
    var values = snapshot?snapshot.values:sh.getRange(dataStart, 1, lastRow - dataStart + 1, numCols).getValues();
    var runningBalance = 0;
    var totalCredit = 0;
    var totalDebit = 0;
    var categoryTotals = {};
    var dailyTrend = {};
    var entries = [];

    for (var i = 0; i < values.length; i++) {
      var r = values[i];
      var sheetRowNum = dataStart + i;
      var dateCell = r[1];
      var desc = String(r[2] || "").trim();
      var cr = parseMoney_(r[3]);
      var dr = parseMoney_(r[4]);
      var cat = String(r[6] || "").trim() || "General";
      var formatted=v118Date_(dateCell,tz),rawD=formatted[0];

      if (!desc && cr === 0 && dr === 0) continue;

      runningBalance += v102Paise_(cr)-v102Paise_(dr);
      totalCredit += v102Paise_(cr);
      totalDebit += v102Paise_(dr);

      if (dr > 0) {
        categoryTotals[cat] = cb97Money_((Number(categoryTotals[cat]) || 0) + dr);
      }
      if (!dailyTrend[rawD]) dailyTrend[rawD] = { credit: 0, debit: 0 };
      dailyTrend[rawD].credit = cb97Money_(dailyTrend[rawD].credit + cr);
      dailyTrend[rawD].debit = cb97Money_(dailyTrend[rawD].debit + dr);

      entries.push({
        rowIndex: sheetRowNum,
        v112Key: v112RowKey_(r),
        date: formatted[1],
        rawDate: rawD,
        description: desc,
        category: cat,
        credit: cr,
        debit: dr,
        balance: runningBalance/100
      });
    }

    return {
      ok: true,
      month: targetMonth,
      sheetName: tabName,
      totalCredit: totalCredit/100,
      totalDebit: totalDebit/100,
      totalBalance: runningBalance/100,
      categoryTotals: categoryTotals,
      dailyTrend: dailyTrend,
      entries: entries
    };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : String(err) };
  }
}
function getDashboardData_(monthKey) {
  var tz = Session.getScriptTimeZone() || "Asia/Kolkata";
  var mk = String(monthKey || Utilities.formatDate(new Date(), tz, "yyyy-MM")).trim();
  var cacheKey = "cb_dash_v17_" + mk;
  var cached = cbCacheGetLarge_(cacheKey);
  if (cached && cached.ok && (!cached.entries || !cached.entries.length || typeof cached.entries[0].v112Key==="string")) return cached;

  var fresh = getDashboardDataUncached_(mk);
  if (fresh && fresh.ok) cbCachePutLarge_(cacheKey, fresh, 45);
  return fresh;
}

function saveTransaction_(payload, heldLock, checkout) {
  var lock = heldLock || LockService.getScriptLock();
  try {
    if (!heldLock) lock.waitLock(15000);
    var ss = getTargetSpreadsheet_();
    var tz = Session.getScriptTimeZone() || "Asia/Kolkata";
    var rawDateStr = (payload && payload.date) ? String(payload.date).trim() : Utilities.formatDate(new Date(), tz, "yyyy-MM-dd");
    var monthKey = rawDateStr.slice(0, 7);
    var sh = getOrCreateMonthSheet_(ss, monthKey);
    var headerRow = findHeaderRow_(sh);

    var rowIndex = payload && payload.rowIndex ? Number(payload.rowIndex) : 0;
    var nowTimePart = Utilities.formatDate(new Date(), tz, "HH:mm:ss");
    var dateObj = new Date(rawDateStr + "T" + nowTimePart);
    if (heldLock&&payload&&/^CB80-B107-/.test(payload.cb80Id)&&/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(payload.bankTime116||'')) dateObj=new Date(rawDateStr+'T'+payload.bankTime116+':00+05:30');
    if (isNaN(dateObj.getTime())) dateObj = new Date();

    var desc = String((payload && payload.description) || "").trim();
    var cat = String((payload && payload.category) || "General").trim() || "General";
    var cr = parseFloat(payload && payload.credit);
    var dr = parseFloat(payload && payload.debit);
    cr = isNaN(cr) || cr < 0 ? 0 : cr;
    dr = isNaN(dr) || dr < 0 ? 0 : dr;
    var typeTag = cr > 0 ? "📈 CREDIT" : "📉 DEBIT";

    var requestId = String(payload && payload.cb80Id || "");
    if (rowIndex && (!Number.isInteger(rowIndex) || rowIndex <= headerRow || rowIndex > sh.getLastRow())) throw Error("Entry no longer exists. Refresh before editing.");
    if (/^CB80-B107-/.test(requestId)&&!heldLock) throw Error('Post from Bank Alerts.');
    if (/^CB80-C115-/.test(requestId)&&!checkout) throw Error("Use Smart Receipt to post this entry.");
    if (/^CB80-R93-/.test(requestId)&&ss.getSheetByName('Checkout_V115')&&v115Journal_(ss).rows.some(function(x){return x.id==='J114-'+requestId.slice(9);})) throw Error('Receipt already linked to checkout');
    if (rowIndex && sh.getMaxColumns()>=9 && /^CB80-C115-/.test(sh.getRange(rowIndex,9).getValue())) throw Error('Linked receipt entry cannot be edited.');
    if (requestId && !rowIndex) {
      v112ProtectMarker_(ss,requestId);
      if (!/^CB80-[a-zA-Z0-9-]{10,80}$/.test(requestId)) throw Error("Invalid request ID");
      if (sh.getMaxColumns() < 9) sh.insertColumnsAfter(sh.getMaxColumns(), 9-sh.getMaxColumns());
      var marker = sh.getRange(headerRow,9);
      if (marker.getValue() !== "CB Sync ID") {
        if (sh.getLastColumn() >= 9) throw Error("Column I is occupied; sync ID cannot be stored safely");
        marker.setValue("CB Sync ID");
      }
      var fast=!checkout&&!heldLock&&payload.snapshot118===true&&/^CB80-(?:[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}|\d{13}-[a-z0-9]+)$/i.test(requestId)
        &&(cr>0)!==(dr>0)&&!/^=/.test(desc)&&!/^=/.test(cat)&&/^\d{4}-\d{2}-\d{2}$/.test(rawDateStr);
      var prior,found;
      if(fast){
        var n=sh.getLastRow()-headerRow;
        prior=n>0?sh.getRange(headerRow+1,1,n,9).getValues():[];
        var idx=prior.findIndex(function(r){return String(r[8]).toLowerCase()===requestId.toLowerCase();});
        found=idx<0?0:idx+headerRow+1;
      }else found=cb80Find_(sh,headerRow+1,9,requestId);
      // V118 posts use the immutable ID in their descriptions. A retry must
      // compare against the original saved label even after JSK numbering.
      if(/^CB80-R93-[a-f0-9-]{36}$/i.test(requestId)&&desc==='Receipt '+requestId.slice(5)){
        var publicNo=v119Lookup_(ss)[requestId.slice(5)];
        if(publicNo)desc='Receipt '+v119BillLabel_(publicNo);
      }
      if (found) {
        var old=sh.getRange(found,2,1,7).getValues()[0];
        if(/^CB80-R93-[a-f0-9-]{36}$/i.test(requestId)&&old[1]==='Receipt '+requestId.slice(5)&&
           String(payload.description||'').trim()===old[1])desc=old[1];
        var oldDate=old[0] instanceof Date ? Utilities.formatDate(old[0],tz,"yyyy-MM-dd") : String(old[0]).slice(0,10);
        if(oldDate!==rawDateStr || String(old[1])!==desc || Number(old[2]||0)!==cr || Number(old[3]||0)!==dr || String(old[5])!==cat) throw Error("Sync ID conflict. Refresh and review the existing entry before retrying.");
        if(fast){
          recalculateMonthSheet_(sh,headerRow);
          SpreadsheetApp.flush();
          try {cbCacheRemoveLarge_("cb_dash_v17_"+monthKey);} catch(cacheError){}
        }
        return {ok:true,rowIndex:found,monthKey:monthKey};
      }
      if(fast) {
        var saved118=v118Append_(sh,headerRow,prior,[0,dateObj,desc,cr,dr,0,cat,typeTag,requestId],monthKey,ss.getSpreadsheetTimeZone()||tz);
        if(saved118)return saved118;
      }
    }
    var savedRowIndex = rowIndex;
    if (rowIndex > headerRow && rowIndex <= sh.getLastRow()) {
      sh.getRange(rowIndex, 2, 1, 7).setValues([[dateObj, desc, cr, dr, 0, cat, typeTag]]);
      savedRowIndex = rowIndex;
    } else {
      var nextRow = Math.max(headerRow + 1, sh.getLastRow() + 1);
      var nextSerial = nextRow - headerRow;
      if(checkout||/^CB80-B107-/.test(requestId))v115Capacity_(sh,nextRow);
      if (requestId) sh.getRange(nextRow, 1, 1, 9).setValues([[nextSerial, dateObj, desc, cr, dr, 0, cat, typeTag, requestId]]);
      else sh.getRange(nextRow, 1, 1, 8).setValues([[nextSerial, dateObj, desc, cr, dr, 0, cat, typeTag]]);
      savedRowIndex = nextRow;
    }

    if (checkout) return {ok:true,rowIndex:savedRowIndex,monthKey:monthKey};
    recalculateMonthSheet_(sh, headerRow);
    try { SpreadsheetApp.flush(); } catch (eFlush) {}
    try { cbCacheBustAll_(monthKey); } catch (eCache) {}
    return { ok: true, rowIndex: savedRowIndex, monthKey: monthKey };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : String(err) };
  } finally { if (!heldLock && lock.hasLock()) lock.releaseLock(); }
}

function deleteTransaction_(rowIndex, monthKey) {
  try {
    var ss = getTargetSpreadsheet_();
    var sh = ss.getSheetByName(monthKeyToTabName_(monthKey));
    if (!sh) return { ok: false, error: "Month sheet not found." };
    var headerRow = findHeaderRow_(sh);
    var rIdx = Number(rowIndex);
    if (rIdx > headerRow && rIdx <= sh.getLastRow()) {
      if(sh.getMaxColumns()>=9&&/^CB80-C115-/.test(sh.getRange(rIdx,9).getValue()))throw Error('Linked receipt entry cannot be deleted.');
      sh.deleteRow(rIdx);
      recalculateMonthSheet_(sh, headerRow);
    }
    try { cbCacheBustAll_(monthKey); } catch (eCache) {}
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : String(err) };
  }
}

function clearMonthEntries_(monthKey) {
  try {
    var ss = getTargetSpreadsheet_();
    var sh = ss.getSheetByName(monthKeyToTabName_(monthKey));
    if (!sh) return { ok: true, message: "No sheet found for this month." };
    var headerRow = findHeaderRow_(sh);
    var lastRow = sh.getLastRow();
    var count = 0;
    if (lastRow > headerRow) {
      count = lastRow - headerRow;
      if(sh.getMaxColumns()>=9&&sh.getRange(headerRow+1,9,count,1).getValues().some(function(r){return /^CB80-C115-/.test(r[0]);}))throw Error('This month has linked receipts. Clear blocked.');
      sh.deleteRows(headerRow + 1, count);
      recalculateMonthSheet_(sh, headerRow);
    }
    cbCacheBustAll_(monthKey);
    return { ok: true, message: "Cleared " + count + " entries!" };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : String(err) };
  }
}

function getUdhaarEntries_(monthKey) {
  try {
    var cachedUdh = cbCacheGetLarge_("cb_udh_v17_all");
    if (cachedUdh && cachedUdh.ok && Array.isArray(cachedUdh.entries)) {
      return cachedUdh;
    }
    var ss = getTargetSpreadsheet_();
    var sh = ensureUdhaarSheet_(ss);
    if (sh.getLastRow() < 6) return { ok: true, entries: [] };

    var rows = sh.getRange(6, 1, sh.getLastRow() - 5, 9).getValues();
    var list = [];

    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var partyVal = String(r[2] || "").trim();
      var lenaAmt = parseMoney_(r[4]);
      var denaAmt = parseMoney_(r[5]);
      if (!partyVal && lenaAmt === 0 && denaAmt === 0) continue;

      var dtRawStr = r[1] instanceof Date ? Utilities.formatDate(r[1], ss.getSpreadsheetTimeZone() || "Asia/Kolkata", "yyyy-MM-dd HH:mm:ss") : String(r[1] || "").trim();
      var isoMonth = "";
      var mIso = dtRawStr.match(/^(\d{4}-\d{2})/);
      var mDmy = dtRawStr.match(/^\d{1,2}\/(\d{1,2})\/(\d{4})/);
      if (mIso) isoMonth = mIso[1];
      else if (mDmy) isoMonth = mDmy[2] + "-" + (mDmy[1].length === 1 ? "0" + mDmy[1] : mDmy[1]);

      var isDena = denaAmt > 0 && lenaAmt === 0;
      var statusLow = String(r[6] || "").trim().toLowerCase();
      var isSettled = (statusLow.indexOf("settled") !== -1);
      var dtInfo = parseDateTimeInput_(dtRawStr, ss.getSpreadsheetTimeZone());
      if (!isoMonth) isoMonth = dtInfo.isoLocal.slice(0, 7);

      list.push({
        id: String(r[8] || ("UDH-" + (i + 1))).trim(),
        dateTime: dtInfo.displayStr,
        dateTimeInput: dtInfo.isoLocal,
        month: isoMonth,
        party: partyVal,
        type: isDena ? "DENA" : "LENA",
        amount: isDena ? denaAmt : lenaAmt,
        note: String(r[3] || "").trim(),
        settled: isSettled,
        settledDate: isSettled ? String(r[7] instanceof Date ? Utilities.formatDate(r[7], ss.getSpreadsheetTimeZone() || "Asia/Kolkata", "dd/MM/yyyy hh:mm a") : r[7] || "").trim() : "",
        recoveredDate: !isSettled ? String(r[7] instanceof Date ? Utilities.formatDate(r[7], ss.getSpreadsheetTimeZone() || "Asia/Kolkata", "dd/MM/yyyy hh:mm a") : r[7] || "").trim() : "",
        _origOrder: i
      });
    }

    // Newest entries first (reverse sheet append order so latest added entry appears at top)
    list.reverse();
    var udhRes = { ok: true, entries: list };
    cbCachePutLarge_("cb_udh_v17_all", udhRes, 60);
    return udhRes;
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : String(err) };
  }
}

function saveUdhaarEntry_(item) {
  var lock=LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    var ss = getTargetSpreadsheet_();
    var sh = ensureUdhaarSheet_(ss);
    var targetId = String((item && item.id) || "").trim();
    if(targetId)v112UdhaarGuard_(ss,targetId,"edit");
    var isDena = (item && item.type === "DENA");
    var amtNum = Number(item && item.amount) || 0;
    var lenaVal = isDena ? 0 : amtNum;
    var denaVal = isDena ? amtNum : 0;
    var partyStr = String((item && item.party) || "").trim();
    var noteStr = String((item && item.note) || "").trim();
    var dtInfo = parseDateTimeInput_((item && (item.dateTimeInput || item.dateTime || item.month)) || "", ss.getSpreadsheetTimeZone());

    var updated = false, changedRow = 0, last118=sh.getLastRow(), snapshot118=null;
    var dataRows=last118>=6?sh.getRange(6, 1, last118 - 5, 9).getValues():[];
    if (targetId && dataRows.length) {
      for (var i = 0; i < dataRows.length; i++) {
        var rowId = String(dataRows[i][8] || "").trim();
        if (rowId && rowId === targetId) {
          sh.getRange(6 + i, 2, 1, 5).setValues([[dtInfo.displayStr, partyStr, noteStr, lenaVal, denaVal]]);
          updated = true; changedRow = 6+i;
          break;
        }
      }
    }

    if (!updated) {
      var nextRow = Math.max(6, last118 + 1);
      v115Capacity_(sh,nextRow);
      changedRow = nextRow;
      var serial = nextRow - 5;
      var newId = targetId || ("UDH-" + Date.now() + "-" + Math.floor(Math.random() * 1000));
      var add118=[serial,dtInfo.displayStr,partyStr,noteStr,lenaVal,denaVal,"⏳ PENDING","",newId];
      sh.getRange(nextRow,1,1,9).setValues([add118]);
      if(!/^=/.test(partyStr)&&!/^=/.test(noteStr)){
        dataRows.push(add118);snapshot118=dataRows;
      }
    }
    formatUdhaarSheetRows_(sh,changedRow,snapshot118);
    SpreadsheetApp.flush();
    try { cbCacheRemoveLarge_("cb_udh_v17_all"); } catch (eCb) {}
    return { ok: true, updated: updated, dateTime: dtInfo.displayStr, dateTimeInput: dtInfo.isoLocal };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : String(err) };
  } finally { if(lock.hasLock())lock.releaseLock(); }
}

function settleUdhaarEntry_(id, settledBool, settledDateStr) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    var ss = getTargetSpreadsheet_();
    v112UdhaarGuard_(ss,id,"settle");
    var sh = ensureUdhaarSheet_(ss);
    var tz = ss.getSpreadsheetTimeZone() || "Asia/Kolkata";
    var nowDt = new Date();
    var settledDisplay = settledBool
      ? Utilities.formatDate(nowDt, tz, "dd/MM/yyyy hh:mm a")
      : "";

    var found = false, changedRow = 0;
    var party = "";
    var note = "";
    var typeCode = "LENA";
    var amount = 0;

    if (sh.getLastRow() >= 6) {
      var rows = sh.getRange(6, 1, sh.getLastRow() - 5, 9).getValues();
      for (var i = 0; i < rows.length; i++) {
        if (String(rows[i][8] || "").trim() === String(id).trim()) {
          found = true; changedRow = 6+i;
          if (settledBool && String(rows[i][6]).toLowerCase().indexOf("settled") !== -1) return { ok: true, settledDate: String(rows[i][7] || "") };
          if (!settledBool && String(rows[i][6]).toLowerCase().indexOf("settled") === -1) { syncUdhaarSettlementToCashbook_(ss, id, "", "", "LENA", 0, false, new Date()); return {ok:true, recoveredDate: rows[i][7] instanceof Date ? Utilities.formatDate(rows[i][7], tz, "dd/MM/yyyy hh:mm a") : String(rows[i][7] || "")}; }
          if (!settledBool && rows[i][7]) nowDt = parseDateTimeInput_(rows[i][7], tz).dateObj;
          party = String(rows[i][2] || "").trim();
          note = String(rows[i][3] || "").trim();
          var lenaAmt = parseMoney_(rows[i][4]);
          var denaAmt = parseMoney_(rows[i][5]);
          typeCode = (denaAmt > 0 && lenaAmt === 0) ? "DENA" : "LENA";
          amount = (typeCode === "DENA") ? denaAmt : lenaAmt;


          break;
        }
      }
    }

    if (!found) return { ok: false, error: "Udhaar entry not found." };
    syncUdhaarSettlementToCashbook_(ss, id, party, note, typeCode, amount, Boolean(settledBool), nowDt);
    var recoveredDisplay = settledBool ? "" : Utilities.formatDate(new Date(), tz, "dd/MM/yyyy hh:mm a");
    sh.getRange(changedRow, 7, 1, 2).setValues([[settledBool ? "✅ SETTLED" : "⏳ PENDING", settledBool ? settledDisplay : recoveredDisplay]]);
    formatUdhaarSheetRows_(sh, changedRow);
    try { cbCacheBustAll_(""); } catch (eCb) {}
    return { ok: true, settledDate: settledDisplay, recoveredDate: recoveredDisplay };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : String(err) };
  } finally { if (lock.hasLock()) lock.releaseLock(); }
}

function deleteUdhaarEntryOnSheet_(id) {
  var lock=LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    var ss = getTargetSpreadsheet_();
    var sh = ensureUdhaarSheet_(ss);
    v112UdhaarGuard_(ss,id,"delete");
    if (sh.getLastRow() >= 6) {
      var rows = sh.getRange(6, 1, sh.getLastRow() - 5, 9).getValues();
      for (var i = rows.length - 1; i >= 0; i--) {
        if (String(rows[i][8] || "").trim() === String(id).trim()) {
          sh.deleteRow(6 + i);
          break;
        }
      }
    }
    syncUdhaarSettlementToCashbook_(ss, id, "", "", "LENA", 0, false, new Date());
    formatUdhaarSheetRows_(sh);
    try { cbCacheBustAll_(""); } catch (eCb) {}
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : String(err) };
  } finally { if(lock.hasLock())lock.releaseLock(); }
}

function getExcelExportInfo_(monthKey) {
  try {
    var ss = getTargetSpreadsheet_();
    var tabName = monthKeyToTabName_(monthKey);
    var sh = ss.getSheetByName(tabName);
    if (!sh) return {ok:false,error:"No entries to export"};
    var url = "https://docs.google.com/spreadsheets/d/" + ss.getId() + "/export?format=xlsx&gid=" + sh.getSheetId();
    return { ok: true, url: url, sheetName: tabName, tempSheetName: "" };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : String(err) };
  }
}

var USERS_SHEET_NAME = "Users_Profile";
var OTP_STORE_PREFIX = "CB_OTP_V1_";

function getUsersSheet_(ss) {
  var sh = ss.getSheetByName(USERS_SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(USERS_SHEET_NAME);
    sh.getRange(1, 1, 1, 9).setValues([[
      "User_ID", "Full_Name", "Email", "Phone", "Role_Or_Business",
      "City_Address", "Password_Hash", "Avatar_Data_Uri", "Updated_At"
    ]]);
    sh.setFrozenRows(1);
    cscProfileStyle_(sh);
    sh.getRange(1, 1, 1, 9)
      .setBackground("#0b2349")
      .setFontColor("#ffffff")
      .setFontWeight("bold");
  }
  return sh;
}

function hashPasswordServer_(passStr) {
  var bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    String(passStr || "") + "|MyCashbookProSalt2026",
    Utilities.Charset.UTF_8
  );
  return bytes.map(function(b) {
    var v = (b < 0 ? b + 256 : b).toString(16);
    return v.length === 1 ? "0" + v : v;
  }).join("");
}

function findUserRowByEmail_(sh, email) {
  var target = String(email || "").trim().toLowerCase();
  if (!target || sh.getLastRow() < 2) return -1;
  var vals = sh.getRange(2, 1, sh.getLastRow() - 1, 9).getValues();
  for (var i = 0; i < vals.length; i++) {
    if (String(vals[i][2] || "").trim().toLowerCase() === target) {
      return 2 + i;
    }
  }
  return -1;
}

function cb84Phone_(value) {
  var v=String(value||"").trim().replace(/[\s()-]/g,"");
  if (/^(?:\+91|91)[6-9]\d{9}$/.test(v)) v=v.slice(-10);
  return /^[6-9]\d{9}$/.test(v)?v:"";
}
function cb84PhoneRows_(sh,phone) {
  if(!phone||sh.getLastRow()<2)return [];
  var rows=sh.getRange(2,4,sh.getLastRow()-1,1).getValues(), out=[];
  rows.forEach(function(r,i){if(cb84Phone_(r[0])===phone)out.push(i+2);});return out;
}
function sanitizeUserRecord_(rowVals) {
  return {
    userId: String(rowVals[0] || ""),
    name: String(rowVals[1] || ""),
    email: String(rowVals[2] || ""),
    phone: String(rowVals[3] || ""),
    business: String(rowVals[4] || ""),
    address: String(rowVals[5] || ""),
    avatarUrl: String(rowVals[7] || ""),
    updatedAt: String(rowVals[8] || "")
  };
}

function registerAccountOnSheet_(payload) {
  var registrationLock;
  try {
    var p = payload;
    if (typeof p === "string") {
      try { p = JSON.parse(p); } catch (e) { p = {}; }
    }
    p = p || {};
    var name = String(p.name || "").trim();
    var email = String(p.email || "").trim().toLowerCase();
    var phone = cb84Phone_(p.phone);
    if (!phone) return {ok:false,error:"Enter a valid 10-digit Indian mobile number."};
    var business = String(p.business || "").trim();
    var address = String(p.address || "").trim();
    var password = String(p.password || "").trim();
    var avatarUrl = String(p.avatarUrl || "").trim();

    if (!name || !email || !password) {
      return { ok: false, error: "Full Name, Email Address, and Password are required." };
    }
    if (email.indexOf("@") === -1 || email.indexOf(".") === -1) {
      return { ok: false, error: "Please enter a valid email address." };
    }
    if (password.length < 8) {
      return { ok: false, error: "Password must be at least 8 characters long." };
    }

    registrationLock = LockService.getScriptLock();
    if (!registrationLock.tryLock(10000)) return {ok:false,error:"Server busy. Please try again shortly."};
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    var sh = getUsersSheet_(ss);
    var existingRow = findUserRowByEmail_(sh, email);
    if (existingRow !== -1) {
      return { ok: false, error: "An account with this email already exists. Please log in." };
    }

    if(cb84PhoneRows_(sh,phone).length) return {ok:false,error:"Mobile number already registered."};
    var userId = "USR-" + Utilities.getUuid().slice(0, 8).toUpperCase();
    var passHash = hashPasswordServer_(password);
    var nowStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || "Asia/Kolkata", "dd/MM/yyyy HH:mm:ss");
    var rowData = [userId, name, email, phone, business, address, passHash, avatarUrl, nowStr];
    sh.appendRow(rowData);
    SpreadsheetApp.flush();
    return {
      ok: true,
      message: "Account created successfully.",
      user: sanitizeUserRecord_(rowData)
    };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : String(err) };
  } finally {
    if (registrationLock && registrationLock.hasLock()) registrationLock.releaseLock();
  }
}

function loginAccountOnSheet_(email, password) {
  try {
    var cleanEmail = String(email || "").trim().toLowerCase();
    var rawPass = String(password || "").trim();
    if (!cleanEmail || !rawPass) {
      return { ok: false, error: "Please enter email or mobile number and password." };
    }
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    var sh = getUsersSheet_(ss);
    var matches = cleanEmail.indexOf("@")>=0 ? [] : cb84PhoneRows_(sh,cb84Phone_(cleanEmail));
    var rowIdx = cleanEmail.indexOf("@")>=0 ? findUserRowByEmail_(sh,cleanEmail) : (matches.length===1?matches[0]:-1);
    if (rowIdx === -1) {
      return { ok: false, error: "Account not found. Please click Create Account first." };
    }
    var vals = sh.getRange(rowIdx, 1, 1, 9).getValues()[0];
    var storedHash = String(vals[6] || "").trim();
    var inputHash = hashPasswordServer_(rawPass);
    if (storedHash !== inputHash && storedHash !== rawPass) {
      return { ok: false, error: "Incorrect password. Please try again or use Forgot Password." };
    }
    return {
      ok: true,
      message: "Signed in successfully.",
      user: sanitizeUserRecord_(vals)
    };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : String(err) };
  }
}

function verifyGoogleLogin_(payload) {
  try {
    var p = payload;
    if (typeof p === "string") {
      try { p = JSON.parse(p); } catch (e) { p = {}; }
    }
    p = p || {};
    var idToken = String(p.idToken || p.credential || "").trim();
    if (!idToken) {
      return { ok: false, error: "Google sign-in token is missing." };
    }
    var resp = UrlFetchApp.fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(idToken), {
      muteHttpExceptions: true
    });
    var info = JSON.parse(resp.getContentText() || "{}");
    if (resp.getResponseCode() !== 200 || !info || !info.email || info.aud !== "289553047156-7cbvkp2186bpe9r07huq306jmja7lgis.apps.googleusercontent.com" || String(info.email_verified) !== "true") {
      return { ok: false, error: "Unable to verify Google account. Please try again." };
    }
    var email = String(info.email).trim().toLowerCase();
    var name = String(info.name || email.split("@")[0]).trim();
    var picture = String(info.picture || "").trim();

    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    var sh = getUsersSheet_(ss);
    var nowStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || "Asia/Kolkata", "dd/MM/yyyy HH:mm:ss");
    var rowIdx = findUserRowByEmail_(sh, email);
    if (rowIdx === -1) {
      var userId = "USR-" + Utilities.getUuid().slice(0, 8).toUpperCase();
      var rowData = [userId, name, email, "", "", "", "", picture, nowStr];
      sh.appendRow(rowData);
      SpreadsheetApp.flush();
      return { ok: true, user: sanitizeUserRecord_(rowData) };
    }
    var curVals = sh.getRange(rowIdx, 1, 1, 9).getValues()[0];
    if (!curVals[1]) curVals[1] = name;
    if (picture && !curVals[7]) curVals[7] = picture;
    curVals[8] = nowStr;
    sh.getRange(rowIdx, 1, 1, 9).setValues([curVals]);
    return { ok: true, user: sanitizeUserRecord_(curVals) };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : String(err) };
  }
}

function sendPasswordResetOtp_(email) {
  try {
    var cleanEmail = String(email || "").trim().toLowerCase();
    if (!cleanEmail || cleanEmail.indexOf("@") === -1) {
      return { ok: false, error: "Please enter a valid registered email address." };
    }
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    var sh = getUsersSheet_(ss);
    var rowIdx = findUserRowByEmail_(sh, cleanEmail);
    if (rowIdx === -1) {
      return { ok: false, error: "No account found with this email address." };
    }
    var vals = sh.getRange(rowIdx, 1, 1, 9).getValues()[0];
    var userName = String(vals[1] || "User");
    var props = PropertiesService.getScriptProperties();
    var prior = props.getProperty(OTP_STORE_PREFIX + cleanEmail);
    if (prior && Date.now() - Number(JSON.parse(prior).sentAt || 0) < 60000) return { ok: false, error: "Please wait 60 seconds before requesting another OTP." };
    var otp = String(100000 + (parseInt(Utilities.getUuid().replace(/-/g, "").slice(0, 8), 16) % 900000));
    props.setProperty(OTP_STORE_PREFIX + cleanEmail, JSON.stringify({
      otp: otp,
      sentAt: Date.now(),
      expiresAt: Date.now() + 10 * 60 * 1000
    }));

    MailApp.sendEmail({
      to: cleanEmail,
      subject: "My Cashbook Pro — Password Reset OTP: " + otp,
      htmlBody:
        "<div style='font-family:Segoe UI,Arial,sans-serif;max-width:480px;margin:0 auto;border:1px solid #cbd5e1;border-radius:12px;overflow:hidden;'>" +
          "<div style='background:#0b49b8;color:#fff;padding:16px 20px;'>" +
            "<h2 style='margin:0;font-size:18px;color:#ffd43b;'>My Cashbook Pro</h2>" +
            "<div style='font-size:12px;opacity:0.9;'>Password Reset Verification</div>" +
          "</div>" +
          "<div style='padding:20px;color:#0f172a;'>" +
            "<p>Hello <strong>" + userName + "</strong>,</p>" +
            "<p>Your 6-digit password reset verification code is below (valid for 10 minutes):</p>" +
            "<div style='font-size:28px;font-weight:800;letter-spacing:6px;background:#eff6ff;color:#0b49b8;padding:12px 16px;border-radius:10px;text-align:center;margin:16px 0;'>" + otp + "</div>" +
            "<p style='font-size:12px;color:#64748b;'>If you did not request this password reset, please ignore this email.</p>" +
          "</div>" +
        "</div>"
    });

    return { ok: true, message: "A 6-digit OTP has been sent to " + cleanEmail + "." };
  } catch (err) {
    return { ok: false, error: "OTP delivery failed: " + (err && err.message ? err.message : String(err)) };
  }
}

function resetPasswordWithOtp_(email, otp, newPassword) {
  try {
    var cleanEmail = String(email || "").trim().toLowerCase();
    var cleanOtp = String(otp || "").trim();
    var nextPass = String(newPassword || "").trim();
    if (!cleanEmail || !cleanOtp || nextPass.length < 4) {
      return { ok: false, error: "Please enter Email, 6-digit OTP, and a new password (minimum 4 characters)." };
    }
    var props = PropertiesService.getScriptProperties();
    var rawRecord = props.getProperty(OTP_STORE_PREFIX + cleanEmail);
    if (!rawRecord) {
      return { ok: false, error: "OTP not found or expired. Please click Send OTP again." };
    }
    var rec = JSON.parse(rawRecord);
    if (Date.now() > Number(rec.expiresAt || 0)) {
      props.deleteProperty(OTP_STORE_PREFIX + cleanEmail);
      return { ok: false, error: "OTP has expired. Please request a new OTP." };
    }
    if (String(rec.otp || "") !== cleanOtp) {
      rec.attempts = Number(rec.attempts || 0) + 1;
      if (rec.attempts >= 5) props.deleteProperty(OTP_STORE_PREFIX + cleanEmail);
      else props.setProperty(OTP_STORE_PREFIX + cleanEmail, JSON.stringify(rec));
      return { ok: false, error: "Invalid OTP. Please check your email and enter the 6-digit code." };
    }
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    var sh = getUsersSheet_(ss);
    var rowIdx = findUserRowByEmail_(sh, cleanEmail);
    if (rowIdx === -1) {
      return { ok: false, error: "User record not found." };
    }
    var nowStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || "Asia/Kolkata", "dd/MM/yyyy HH:mm:ss");
    props.setProperty(v113EpochKey_(String(sh.getRange(rowIdx,1).getValue())),Utilities.getUuid());
    sh.getRange(rowIdx, 7).setValue(hashPasswordServer_(nextPass));
    sh.getRange(rowIdx, 9).setValue(nowStr);
    SpreadsheetApp.flush();
    props.deleteProperty(OTP_STORE_PREFIX + cleanEmail);
    return { ok: true, message: "Password updated successfully. Please log in with your new password." };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : String(err) };
  }
}

function updateUserProfileOnSheet_(profile) {
  var lock=LockService.getScriptLock();
  try {
    var p=typeof profile==="string"?JSON.parse(profile):profile;
    if(!cb83Account_||!p) throw Error("Sign in again");
    lock.waitLock(10000);
    var sh=getUsersSheet_(SpreadsheetApp.openById(SPREADSHEET_ID));
    var row=findUserRowByEmail_(sh,cb83Account_.email);
    if(row<2) throw Error("Account not found");
    var v=sh.getRange(row,1,1,9).getValues()[0];
    if(String(v[0])!==cb83Account_.id) throw Error("Account mismatch");
    var phone=cb84Phone_(p.phone);
    if(String(p.phone||"").trim()&&!phone) throw Error("Enter a valid 10-digit Indian mobile number");
    if(cb84PhoneRows_(sh,phone).some(function(i){return i!==row;})) throw Error("Mobile number already registered");
    var name=String(p.name||"").trim(); if(!name)throw Error("Full name required");
    v[1]=name;v[3]=phone;v[4]=String(p.business||"");v[5]=String(p.address||"");
    if(p.avatarUrl)v[7]=String(p.avatarUrl);
    v[8]=Utilities.formatDate(new Date(),"Asia/Kolkata","dd/MM/yyyy HH:mm:ss");
    sh.getRange(row,1,1,9).setValues([v]);SpreadsheetApp.flush();return {ok:true,user:sanitizeUserRecord_(v)};
  } catch(e){return {ok:false,error:e.message};} finally {if(lock.hasLock())lock.releaseLock();}
}

function handleBridgeRequest_(e) {
  var params = (e && e.parameter) ? Object.assign({}, e.parameter) : {};
  var action = String(params.action || "").trim();
  if (e && e.postData && e.postData.contents) {
    try {
      var parsedPost = JSON.parse(e.postData.contents);
      if (parsedPost && typeof parsedPost === "object") {
        if (parsedPost.action) action = String(parsedPost.action).trim();
        params = Object.assign({}, params, parsedPost);
      }
    } catch (errPost) {}
  }
  if (!action) return null;

  var result = { ok: false, error: "Unknown action: " + action };
  try {
    if (!e.postData) throw new Error("Use secure POST API");
    var publicActions = ["registerAccountOnSheet","loginAccountOnSheet","verifyGoogleLogin","sendPasswordResetOtp","resetPasswordWithOtp"];
    if (action === "v114PhoneLogin") {
      if (!parsedPost || parsedPost.action !== action) throw Error("Use device sign-in via POST");
    } else if (action === "v107GmailIngest") {
      // Only a body-supplied key, verified inside the Bank Sync lock, may ingest Gmail.
      if (!parsedPost || parsedPost.action !== action || typeof parsedPost.importKey !== "string") throw Error("Invalid Bank Sync request");
    } else if (publicActions.indexOf(action) < 0) {
      cb83Account_ = cb83Session_(params.sessionToken);
      if (action === "updateUserProfileOnSheet") {
        var pp = typeof params.profile === "string" ? JSON.parse(params.profile) : params.profile;
        if (!pp || String(pp.email).toLowerCase() !== cb83Account_.email) throw new Error("Account mismatch");
      }
    }
    if (action === "v114PhoneLogin") {
      result=cb114PhoneLogin_(parsedPost);
    } else if (action === "v114Phone") {
      result=cb114ManagePhone_(parsedPost);
    } else if (["v107GmailIngest","v107Import","v107List","v107Review","v107Key"].indexOf(action)>=0) {
      result=v107Bank_(params,action);
    } else if (action === "v118Bank") {
      result=v118Bank_(params);
    } else if (action === "v116Banking") {
      result=v116Banking_(params);
    } else if (action === "v115Service") {
      result=v115Service_(params);
    } else if (action === "v114Business") {
      result=v114Business_(params);
    } else if (action === "v114Reconcile") {
      result=v114Reconcile_(params);
    } else if (action === "v113Desk") {
      result=v113Desk_(params);
    } else if (action === "v113Sync") {
      result=v113Sync_(params);
    } else if (action === "v113Security") {
      result=v113Security_(params);
    } else if (action === "v112Smart") {
      result=v112Smart_(params);
    } else if (action === "v111Accounts") {
      result=v111Accounts_(params);
    } else if (action === "v93Logout") {
      CacheService.getScriptCache().remove("CB83_SESSION_"+params.sessionToken); result={ok:true};
    } else if (action === "v97ReceiptTools") { result=v97ReceiptTools_(params);
    } else if (action === "v96Business") { result=v96Business_(params);
    } else if (action === "v102Categories") { result=v102Categories_(params);
    } else if (action === "v93Sync") { result=v93Sync_(params);
    } else if (action === "v93AdminSet") { result=v93AdminSet_(params);
    } else if (action === "v99AdminOverview") { result=v99AdminOverview_();
    } else if (action === "v88Admin") {
      if (!cb83Account_ || cb83Account_.id !== "USR-923B8656" || cb83Account_.email !== "csc.kaitsatnam@gmail.com") throw Error("Admin access denied");
      var sh88=getUsersSheet_(SpreadsheetApp.openById(SPREADSHEET_ID));
      var rows89=sh88.getLastRow()>1?sh88.getRange(2,1,sh88.getLastRow()-1,5).getDisplayValues():[]; result={ok:true,count:rows89.length,users:rows89.map(function(x){return {name:x[1],email:x[2],business:x[4],id:x[0],blocked:v93Blocked_(x[0])};})};
    } else if (action === "v86Settings") {
      result = v86Settings_(params);
    } else if (action === "getInitialBundle") {
      result = getInitialBundle_(params.monthKey || params.month || "");
    } else if (action === "getDashboardData") {
      result = getDashboardData_(params.monthKey || params.month || "");
    } else if (action === "cb80Confirm") {
      result = cb80Confirm_(typeof params.items === "string" ? JSON.parse(params.items) : params.items);
    } else if (action === "saveTransaction") {
      var txPayload = params.payload;
      if (typeof txPayload === "string") {
        try { txPayload = JSON.parse(txPayload); } catch (e1) { txPayload = null; }
      }
      if (!txPayload || typeof txPayload !== "object") {
        txPayload = {
          rowIndex: params.rowIndex || "",
          date: params.date || "",
          description: params.description || "",
          category: params.category || "General",
          credit: params.credit || "",
          debit: params.debit || ""
        };
      }
      result = txPayload.rowIndex && txPayload.v112Key ? v112Smart_({op:"edit",id:txPayload.v112RequestId,month:txPayload.date.slice(0,7),key:txPayload.v112Key,rowIndex:txPayload.rowIndex,payload:txPayload}) : saveTransaction_(txPayload);
    } else if (action === "deleteTransaction") {
      result = deleteTransaction_(params.rowIndex, params.monthKey || params.month || "");
    } else if (action === "clearMonthEntries") {
      result = clearMonthEntries_(params.monthKey || params.month || "");
    } else if (action === "getUdhaarEntries") {
      result = getUdhaarEntries_(params.monthKey || params.month || "");
    } else if (action === "saveUdhaarEntry") {
      var udhItem = params.item;
      if (typeof udhItem === "string") {
        try { udhItem = JSON.parse(udhItem); } catch (e2) { udhItem = null; }
      }
      if (!udhItem || typeof udhItem !== "object") {
        udhItem = {
          id: params.id || "",
          dateTime: params.dateTime || "",
          month: params.month || "",
          party: params.party || "",
          type: params.type || "LENA",
          amount: params.amount || 0,
          note: params.note || ""
        };
      }
      result = saveUdhaarEntry_(udhItem);
    } else if (action === "settleUdhaarEntry") {
      var settledBool = (params.settledBool === true || String(params.settledBool).toLowerCase() === "true");
      result = settleUdhaarEntry_(params.id, settledBool, params.settledDateStr || "");
    } else if (action === "deleteUdhaarEntryOnSheet") {
      result = deleteUdhaarEntryOnSheet_(params.id);
    } else if (action === "getExcelExportInfo") {
      result = getExcelExportInfo_(params.monthKey || params.month || "");
    } else if (action === "registerAccountOnSheet") {
      var regP = params.payload;
      if (typeof regP === "string") {
        try { regP = JSON.parse(regP); } catch (er1) { regP = null; }
      }
      if (!regP || typeof regP !== "object") {
        regP = {
          name: params.name || "",
          email: params.email || "",
          phone: params.phone || "",
          business: params.business || "",
          address: params.address || "",
          password: params.password || "",
          avatarUrl: params.avatarUrl || ""
        };
      }
      result = registerAccountOnSheet_(regP);
    } else if (action === "loginAccountOnSheet") {
      result = loginAccountOnSheet_(params.email || "", params.password || "");
    } else if (action === "verifyGoogleLogin") {
      var gP = params.payload;
      if (typeof gP === "string") {
        try { gP = JSON.parse(gP); } catch (erG) { gP = null; }
      }
      if (!gP || typeof gP !== "object") {
        gP = { idToken: params.idToken || params.credential || "" };
      }
      result = verifyGoogleLogin_(gP);
    } else if (action === "sendPasswordResetOtp") {
      result = sendPasswordResetOtp_(params.email || "");
    } else if (action === "resetPasswordWithOtp") {
      result = resetPasswordWithOtp_(params.email || "", params.otp || "", params.newPassword || "");
    } else if (action === "updateUserProfileOnSheet") {
      var profP = params.profile;
      if (typeof profP === "string") {
        try { profP = JSON.parse(profP); } catch (er2) { profP = null; }
      }
      if (!profP || typeof profP !== "object") {
        profP = {
          name: params.name || "",
          email: params.email || "",
          phone: params.phone || "",
          business: params.business || "",
          address: params.address || "",
          avatarUrl: params.avatarUrl || ""
        };
      }
      result = updateUserProfileOnSheet_(profP);
    } else if (action === "sendContactNoteEmail") {
      var noteP = params.payload;
      if (typeof noteP === "string") {
        try { noteP = JSON.parse(noteP); } catch (erNote) { noteP = null; }
      }
      if (!noteP || typeof noteP !== "object") {
        noteP = {
          name: params.name || "",
          email: params.email || "",
          topic: params.topic || "General Support",
          message: params.message || ""
        };
      }
      result = sendContactNoteEmail_(noteP);
    }
  } catch (err) {
    result = { ok: false, error: err && err.message ? err.message : String(err) };
  }

  if (result.ok && result.user && ["registerAccountOnSheet","loginAccountOnSheet","verifyGoogleLogin"].indexOf(action)>=0) {
    try { result.user.sessionToken = cb83Issue_(result.user); } catch (ex) { result = {ok:false,error:"Account storage setup failed. Please sign in again."}; }
  }
  var jsonStr = JSON.stringify(result);
  var callback = String(params.callback || "").replace(/[^A-Za-z0-9_$]/g, "");
  if (false && callback) {
    return ContentService.createTextOutput(callback + "(" + jsonStr + ");")
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(jsonStr)
    .setMimeType(ContentService.MimeType.JSON);
}


function sendContactNoteEmail_(payload) {
  try {
    var data = (payload && typeof payload === "object") ? payload : {};
    if (typeof payload === "string") {
      try { data = JSON.parse(payload); } catch (e0) { data = {}; }
    }
    var senderName = String(data.name || "").trim();
    var senderEmail = String(data.email || "").trim();
    var topic = String(data.topic || "General Support").trim();
    var message = String(data.message || "").trim();

    if (!senderName || !senderEmail || !message) {
      return { ok: false, error: "Please fill Name, Email, and Message." };
    }

    var recipient = "csc.kaitsatnam@gmail.com";
    var slaWindow = "within 24 hours (1 business day)";
    var tz = Session.getScriptTimeZone() || "Asia/Kolkata";
    var nowStr = Utilities.formatDate(new Date(), tz, "dd/MM/yyyy HH:mm:ss");
    var subject = "[My Cashbook Pro] " + topic + " — from " + senderName;
    var body =
      "New Quick Support Note received from My Cashbook Pro\n" +
      "--------------------------------------------------\n" +
      "Time       : " + nowStr + "\n" +
      "Name       : " + senderName + "\n" +
      "Email      : " + senderEmail + "\n" +
      "Topic      : " + topic + "\n" +
      "--------------------------------------------------\n" +
      "Message:\n" + message + "\n";

    MailApp.sendEmail({
      to: recipient,
      replyTo: senderEmail,
      subject: subject,
      body: body
    });

    var autoReplySent = false;
    var autoReplyNote = "";
    try {
      var replySubject = "We received your support request — My Cashbook Pro (" + topic + ")";
      var replyBody =
        "Namaste " + senderName + ",\n\n" +
        "Thank you for contacting My Cashbook Pro Support.\n" +
        "We have received your message regarding \"" + topic + "\" on " + nowStr + ".\n\n" +
        "Expected Response Time:\n" +
        "Our support team will review your request and get back to you " + slaWindow + ".\n\n" +
        "Your Submitted Message:\n" +
        "--------------------------------------------------\n" +
        message + "\n" +
        "--------------------------------------------------\n\n" +
        "For urgent updates, you can also visit:\n" +
        "https://officialkaitsatnam.github.io/My-Cashbook-Pro/\n\n" +
        "Warm regards,\n" +
        "My Cashbook Pro Support Team (Satnam Kait)\n" +
        "Support Email: " + recipient;

      MailApp.sendEmail({
        to: senderEmail,
        replyTo: recipient,
        name: "My Cashbook Pro Support",
        subject: replySubject,
        body: replyBody
      });
      autoReplySent = true;
    } catch (arErr) {
      autoReplySent = false;
      autoReplyNote = " (Auto-reply skipped: " + (arErr && arErr.message ? arErr.message : String(arErr)) + ")";
    }

    var finalMsg = autoReplySent
      ? ("Support note sent to " + recipient + "! A confirmation email has also been sent to " + senderEmail + " (response " + slaWindow + ").")
      : ("Support note sent to " + recipient + "!" + autoReplyNote);

    return {
      ok: true,
      autoReplySent: autoReplySent,
      sla: slaWindow,
      message: finalMsg
    };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : String(err) };
  }
}

function doPost(e) {
  cb83Account_=null;
  var bridged = handleBridgeRequest_(e);
  if (bridged) return bridged;
  return ContentService.createTextOutput(JSON.stringify({ ok: false, error: "No action provided." }))
    .setMimeType(ContentService.MimeType.JSON);
}


// --- v16 Fast Cache & Combined Initial Bundle ---
function cbCacheBustAll_(monthKey) {
  try {
    var tz = Session.getScriptTimeZone() || "Asia/Kolkata";
    var curMk = Utilities.formatDate(new Date(), tz, "yyyy-MM");
    var cleanMonth = String(monthKey || "").trim();
    var cache = CacheService.getScriptCache();

    // Remove chunked v17 cache entries, including all their data chunks.
    cbCacheRemoveLarge_("cb_udh_v17_all");
    cbCacheRemoveLarge_("cb_dash_v17_" + curMk);
    if (cleanMonth && curMk!==cleanMonth) cbCacheRemoveLarge_("cb_dash_v17_" + cleanMonth);

    // Also clear legacy v16 keys left by earlier app versions.
    var legacyKeys = ["cb_udh_v16_all", "cb_dash_v16_" + curMk];
    if (cleanMonth) legacyKeys.push("cb_dash_v16_" + cleanMonth);
    cache.removeAll(legacyKeys);
  } catch (e) {}
}

/**
 * Large JSON cache helpers.
 * CacheService limits each value to about 100 KB. Store larger JSON payloads
 * as small chunks and publish the manifest only after all chunks are written.
 */
function v102CacheKey_(key){return (cb83Account_ ? cb83Account_.id+":"+cb83Account_.book : "system")+":v102:"+key;}
function cbCacheGetLarge_(key) {
  key = v102CacheKey_(key);
  try {
    var cache = CacheService.getScriptCache();
    var manifest = cache.get(key);
    if (!manifest) return null;
    var match = String(manifest).match(/^CBL1\|(\d+)\|(\d+)$/);
    if (!match) return null;
    var count = Number(match[1]);
    var expectedLength = Number(match[2]);
    if (!count || count > 500) return null;

    var parts = [];
    for (var batchStart = 0; batchStart < count; batchStart += 100) {
      var batchKeys = [];
      var batchEnd = Math.min(batchStart + 100, count);
      for (var k = batchStart; k < batchEnd; k++) batchKeys.push(key + "__" + k);
      var batchValues = cache.getAll(batchKeys);
      for (var j = 0; j < batchKeys.length; j++) {
        var part = batchValues[batchKeys[j]];
        if (part === null || part === undefined) return null;
        parts.push(part);
      }
    }
    var joined = parts.join("");
    if (joined.length !== expectedLength) return null;
    return JSON.parse(joined);
  } catch (e) {
    return null;
  }
}

function cbCachePutLarge_(key, obj, sec) {
  var rawKey=key;
  key = v102CacheKey_(key);
  try {
    var cache = CacheService.getScriptCache();
    var serialized = JSON.stringify(obj);
    if (!serialized) return false;
    cbCacheRemoveLarge_(rawKey);

    // 18,000 UTF-16 code units stays comfortably below CacheService's
    // per-value byte limit, including Hindi and other multi-byte text.
    var chunkSize = 18000;
    var parts = [];
    var start = 0;
    while (start < serialized.length) {
      var end = Math.min(start + chunkSize, serialized.length);
      // Never split a UTF-16 surrogate pair (for example, emoji).
      if (end < serialized.length) {
        var lastCode = serialized.charCodeAt(end - 1);
        if (lastCode >= 0xD800 && lastCode <= 0xDBFF) end--;
      }
      parts.push(serialized.slice(start, end));
      start = end;
    }
    var count = parts.length;
    if (!count || count > 500) return false;

    for (var batchStart = 0; batchStart < count; batchStart += 100) {
      var batchValues = {};
      var batchEnd = Math.min(batchStart + 100, count);
      for (var i = batchStart; i < batchEnd; i++) {
        batchValues[key + "__" + i] = parts[i];
      }
      cache.putAll(batchValues, sec || 60);
    }
    // Manifest is written last so incomplete writes are never treated as valid.
    cache.put(key, "CBL1|" + count + "|" + serialized.length, sec || 60);
    return true;
  } catch (e) {
    return false;
  }
}

function cbCacheRemoveLarge_(key) {
  key = v102CacheKey_(key);
  try {
    var cache = CacheService.getScriptCache();
    var manifest = cache.get(key);
    var match = manifest && String(manifest).match(/^CBL1\|(\d+)\|(\d+)$/);
    var keys = [key];
    if (match) {
      var count = Math.min(Number(match[1]) || 0, 500);
      for (var i = 0; i < count; i++) keys.push(key + "__" + i);
    }
    for (var batchStart = 0; batchStart < keys.length; batchStart += 100) {
      cache.removeAll(keys.slice(batchStart, batchStart + 100));
    }
  } catch (e) {}
}

function getInitialBundle_(monthKey) {
  try {
    var tz = Session.getScriptTimeZone() || "Asia/Kolkata";
    var mk = String(monthKey || Utilities.formatDate(new Date(), tz, "yyyy-MM")).trim();
    var dash = getDashboardData_(mk);
    if(!dash||dash.ok===false)return {ok:false,error:dash&&dash.error||"Statement load failed"};
    var udh = getUdhaarEntries_(mk);
    if(!udh||udh.ok===false)return {ok:false,error:udh&&udh.error||"Udhaar load failed"};
    return {
      ok: true,
      month: mk,
      dashboard: dash,
      udhaar: udh || { ok: true, entries: [] }
    };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : String(err) };
  }
}

function cb80Find_(sh,start,col,id) {
  if (!sh || sh.getLastRow()<start || sh.getMaxColumns()<col) return 0;
  var cell=sh.getRange(start,col,sh.getLastRow()-start+1,1).createTextFinder(id).matchEntireCell(true).findNext();
  return cell ? cell.getRow() : 0;
}
function cb80Confirm_(items) {
  if (!Array.isArray(items) || items.length>20) return {ok:false,error:"Invalid confirmation batch"};
  var ss=getTargetSpreadsheet_(), confirmed=[], sheets={};
  items.forEach(function(x){
    if (!x || typeof x.id!=="string") return;
    var sh, row=0;
    if(x.kind==="main" && /^CB80-[a-zA-Z0-9-]{10,80}$/.test(x.id) && /^\d{4}-(0[1-9]|1[0-2])$/.test(x.month)) {
      if (!(x.month in sheets)) sheets[x.month]=ss.getSheetByName(monthKeyToTabName_(x.month));
      sh=sheets[x.month]; if(sh && sh.getMaxColumns()>=9 && sh.getRange(findHeaderRow_(sh),9).getValue()==="CB Sync ID") row=cb80Find_(sh,findHeaderRow_(sh)+1,9,x.id);
    } else if(x.kind==="udhaar" && /^UDH-[0-9-]+$/.test(x.id)) { sh=ss.getSheetByName(UDHAAR_SHEET_NAME); row=cb80Find_(sh,6,9,x.id); }
    if(row) confirmed.push(x.id);
  });
  return {ok:true,confirmed:confirmed};
}

// V83: private account routing. Never infer ownership of historical shared ledger.
var cb83Account_ = null;
function cb83Issue_(user) {
  var id=String(user.userId), email=String(user.email).toLowerCase();
  if(v93Blocked_(id)) throw Error("Account disabled");
  if (!/^USR-[A-Z0-9]+$/.test(id)) throw new Error("Invalid account ID");
  var props=PropertiesService.getScriptProperties(), key="CB83_BOOK_"+id;
  var lock=LockService.getScriptLock(); lock.waitLock(20000);
  var book;
  try {
    book=props.getProperty(key);
    if (!book) {
      var displayName=String(user.name || "").trim().replace(/[\x00-\x1F\x7F]/g," ").replace(/\s+/g," ").trim().slice(0,100) || id;
      var title="My Cashbook - "+displayName;
      if (DriveApp.getFilesByName(title).hasNext()) title += " ("+id+")";
      var ss=SpreadsheetApp.create(title);
      ss.setSpreadsheetTimeZone("Asia/Kolkata");
      book=ss.getId(); props.setProperty(key,book);
      DriveApp.getFileById(book).moveTo(DriveApp.getFolderById("1rbT2AvDkTnD3-2zut_6YyJM-Pch7YZgt"));
    }
    var target=SpreadsheetApp.openById(book);
    var blank=target.getSheetByName("Sheet1");
    if(blank && blank.getLastRow()===0 && blank.getLastColumn()===0){
      getOrCreateMonthSheet_(target,Utilities.formatDate(new Date(),"Asia/Kolkata","yyyy-MM"));
      ensureUdhaarSheet_(target);
      if(target.getSheets().length>1)target.deleteSheet(blank);
    }
  } finally {lock.releaseLock();}
  var token=Utilities.getUuid()+Utilities.getUuid();
  CacheService.getScriptCache().put("CB83_SESSION_"+token,JSON.stringify({id:id,email:email,book:book,v113Epoch:v113Epoch_(id)}),21600);
  return token;
}
function cb83Session_(token) {
  if (!/^[a-f0-9-]{72}$/i.test(String(token||""))) throw new Error("Sign in again");
  var raw=CacheService.getScriptCache().get("CB83_SESSION_"+token);
  if (!raw) throw new Error("Session expired. Sign in again");
  var account=JSON.parse(raw);
  if(v93Blocked_(account.id)) throw Error("Authentication required: account disabled");
  if(PropertiesService.getScriptProperties().getProperty("CB83_BOOK_"+account.id)!==account.book) throw Error("Authentication required: account storage changed; sign in again");
  if((account.v113Epoch||"")!==v113Epoch_(account.id))throw Error("Session expired. Sign in again");
  return account;
}

function cscStyle_(sh, udh) {
 var styles={"November-2026": [[1, 1, "Arial", 13.0, true, "#0F172A", "#FFFFFF"], [2, 1, "Roboto", 10.0, true, "#DCFCE7", "#166534"], [2, 3, "Roboto", 10.0, true, "#FEE2E2", "#991B1B"], [2, 5, "Roboto", 10.0, true, "#DBEAFE", "#1E40AF"], [2, 7, "Roboto", 10.0, true, "#F1F5F9", "#334155"], [3, 1, "Google Sans", 12.0, true, "#16A34A", "#FFFFFF"], [3, 3, "Google Sans", 12.0, true, "#DC2626", "#FFFFFF"], [3, 5, "Google Sans", 12.0, true, "#2563EB", "#FFFFFF"], [3, 7, "Google Sans", 12.0, true, "#334155", "#FFFFFF"], [5, 1, "Roboto", 11.0, true, "#0F172A", "#FFFFFF"], [5, 2, "Roboto", 11.0, true, "#0F172A", "#FFFFFF"], [5, 3, "Roboto", 11.0, true, "#0F172A", "#FFFFFF"], [5, 4, "Roboto", 11.0, true, "#0F172A", "#FFFFFF"], [5, 5, "Roboto", 11.0, true, "#0F172A", "#FFFFFF"], [5, 6, "Roboto", 11.0, true, "#0F172A", "#FFFFFF"], [5, 7, "Arial", 11.0, true, "#0F172A", "#FFFFFF"], [5, 8, "Arial", 11.0, true, "#0F172A", "#FFFFFF"], [6, 1, "Roboto", 10.0, true, "#F8FAFC", "#1F2837"], [6, 2, "Roboto", 10.0, false, "#F8FAFC", "#1F2837"], [6, 3, "Roboto", 10.0, true, "#F8FAFC", "#1F2837"], [6, 4, "Roboto", 10.0, true, "#F8FAFC", "#15803D"], [6, 5, "Roboto", 10.0, true, "#F8FAFC", "#B91C1C"], [6, 6, "Roboto", 10.0, true, "#F8FAFC", "#1D4ED8"], [6, 7, "Arial", 10, false, null, null], [6, 8, "Arial", 10, false, null, null]], "Udhaar_Khata": [[1, 1, "Arial", 12.0, true, "#062873", "#FFFFFF"], [2, 1, "Arial", 10.0, true, "#DBEAFE", "#0B2349"], [2, 3, "Arial", 10.0, true, "#DBEAFE", "#0B2349"], [2, 5, "Arial", 10.0, true, "#DBEAFE", "#0B2349"], [2, 8, "Arial", 10.0, true, "#DBEAFE", "#0B2349"], [3, 1, "Arial", 13.0, true, "#EFFDF5", "#15803D"], [3, 3, "Arial", 13.0, true, "#FFF1F2", "#DC2626"], [3, 5, "Arial", 13.0, true, "#EFF6FF", "#0B49B8"], [3, 8, "Arial", 13.0, true, "#F1F5F9", "#0F172A"], [5, 1, "Arial", 10.0, true, "#0B2349", "#FFFFFF"], [5, 2, "Arial", 10.0, true, "#0B2349", "#FFFFFF"], [5, 3, "Arial", 10.0, true, "#0B2349", "#FFFFFF"], [5, 4, "Arial", 10.0, true, "#0B2349", "#FFFFFF"], [5, 5, "Arial", 10.0, true, "#0B2349", "#FFFFFF"], [5, 6, "Arial", 10.0, true, "#0B2349", "#FFFFFF"], [5, 7, "Arial", 10.0, true, "#0B2349", "#FFFFFF"], [5, 8, "Arial", 10.0, true, "#0B2349", "#FFFFFF"], [5, 9, "Arial", 10.0, true, "#0B2349", "#FFFFFF"], [6, 1, "Arial", 10, true, "#FFFFFF", "#334155"], [6, 2, "Arial", 10, false, "#FFFFFF", "#334155"], [6, 3, "Arial", 10, true, "#FFFFFF", "#0F172A"], [6, 4, "Arial", 10, false, "#FFFFFF", "#1E293B"], [6, 5, "Arial", 10, true, "#FFFFFF", "#15803D"], [6, 6, "Arial", 10, false, "#FFFFFF", "#94A3B8"], [6, 7, "Arial", 10, true, "#FFFFFF", "#B45309"], [6, 8, "Arial", 10, false, "#FFFFFF", "#64748B"], [6, 9, "Arial", 9.0, false, "#FFFFFF", "#64748B"]]};
 var a=styles[udh?"Udhaar_Khata":"November-2026"];
 a.forEach(function(x){var r=sh.getRange(x[0],x[1]); if(x[0]===6) r=sh.getRange(6,x[1],sh.getMaxRows()-5,1); r.setFontFamily(x[2]).setFontSize(x[3]).setFontWeight(x[4]?"bold":"normal"); if(x[5])r.setBackground(x[5]);if(x[6])r.setFontColor(x[6]);});
 var widths=udh?[68,155,175,210,130,130,125,165,175]:[76,133,251,131,131,141,171,111,190]; widths.forEach(function(v,i){sh.setColumnWidth(i+1,v);}); sh.setRowHeight(1,36);sh.setRowHeight(5,30);sh.setFrozenRows(5);
}
function cscProfileStyle_(sh){sh.getRange(1,1,sh.getMaxRows(),9).setFontFamily("Roboto").setFontSize(10);sh.getRange(1,1,1,9).setBackground("#0f172a").setFontColor("#ffffff").setFontWeight("bold").setFontSize(11).setWrap(true);sh.setRowHeight(1,38);[150,210,250,145,210,250,180,180,180].forEach(function(v,i){sh.setColumnWidth(i+1,v);});sh.setFrozenRows(1);}

function v86Settings_(p){
 var lock=LockService.getScriptLock();lock.waitLock(20000);
 try{var ss=SpreadsheetApp.openById(cb83Account_.book), sh=ss.getSheetByName('Business_Settings');
 if(!sh){sh=ss.insertSheet('Business_Settings');sh.getRange('A1:B1').setValues([['Settings JSON','Rate list JSON']]);sh.hideSheet();}
 var r=sh.getRange('A2:B2'), old=r.getValues()[0];
 if(p.settings!==undefined){var a=JSON.stringify(p.settings);if(a.length>45000)throw Error('Settings too large');old[0]=a;}
 if(p.rates!==undefined){if(!Array.isArray(p.rates)||p.rates.length>300||p.rates.some(function(x){return !x||typeof x.name!=='string'||x.name.length>120||!Number.isFinite(x.rate)||x.rate<0;}))throw Error('Invalid rates');old[1]=JSON.stringify(p.rates);if(old[1].length>45000)throw Error('Rates too large');}
 if(p.settings!==undefined||p.rates!==undefined)r.setValues([old]);
 return {ok:true,settings:old[0]?JSON.parse(old[0]):null,rates:old[1]?JSON.parse(old[1]):null};
 }finally{lock.releaseLock();}}

function v93Blocked_(id){return PropertiesService.getScriptProperties().getProperty('V93_BLOCK_'+id)==='1';}
function v93AdminSet_(p){
 if(!cb83Account_||cb83Account_.id!=='USR-923B8656'||cb83Account_.email!=='csc.kaitsatnam@gmail.com')throw Error('Admin access denied');
 if(!/^USR-[A-Z0-9]+$/.test(p.id)||p.id===cb83Account_.id||typeof p.blocked!=='boolean')throw Error('Invalid account');
 var ss=SpreadsheetApp.openById(SPREADSHEET_ID),sh=getUsersSheet_(ss);
 if(!sh.getRange(2,1,Math.max(1,sh.getLastRow()-1),1).createTextFinder(p.id).matchEntireCell(true).findNext())throw Error('Account not found');
 var lock=LockService.getScriptLock();lock.waitLock(10000);try{
 var log=ss.getSheetByName('Admin_Audit')||ss.insertSheet('Admin_Audit');if(!log.getLastRow())log.appendRow(['Time','Admin','Account','Action']);
 log.appendRow([new Date(),cb83Account_.id,p.id,p.blocked?'Block':'Activate']);
 var props=PropertiesService.getScriptProperties();if(p.blocked){props.setProperty('V93_BLOCK_'+p.id,'1');props.deleteProperty(cb114FpKey_(p.id));}else props.deleteProperty('V93_BLOCK_'+p.id);return {ok:true};
 }finally{lock.releaseLock();}
}
function v93Sync_(p){
 var lock=LockService.getScriptLock();lock.waitLock(10000);try{
 var ss=getTargetSpreadsheet_(),sh=ss.getSheetByName('Receipt_Cloud_V93');
 if(!sh){sh=ss.insertSheet('Receipt_Cloud_V93');sh.getRange(1,1,1,2).setValues([['Receipt ID','JSON']]);sh.hideSheet();}
 if(sh.getRange(1,1).getValue()!=='Receipt ID')throw Error('Check cloud receipt sheet');
 v119LegacyMax_(p.legacy119);
 var props=PropertiesService.getScriptProperties(),key='V93_CAT_'+cb83Account_.id;
 var cats=JSON.parse(props.getProperty(key)||'[]');
 if(p.categories!==undefined){if(!Array.isArray(p.categories)||p.categories.length>100||p.categories.some(function(x){return typeof x!=='string'||x.length>80;}))throw Error('Invalid categories');cats=Array.from(new Set(cats.concat(p.categories)));if(cats.length>100||JSON.stringify(cats).length>3000)throw Error('Category limit');props.setProperty(key,JSON.stringify(cats));}
 var rows=sh.getLastRow()>1?sh.getRange(2,1,sh.getLastRow()-1,2).getValues():[],seen={};rows.forEach(function(r){seen[r[0]]=r[1];});
 var incoming=p.receipts||[];if(!Array.isArray(incoming)||incoming.length>50)throw Error('Invalid receipt batch');
 var add=[];incoming.forEach(function(r){if(!r||!/^R93-[a-f0-9-]{36}$/i.test(r.bill)||!r.fields||!Number.isFinite(Date.parse(r.date)))throw Error('Invalid receipt');var j=JSON.stringify(r);if(j.length>20000)throw Error('Receipt too large');if(seen[r.bill]&&seen[r.bill]!==j)throw Error('Receipt conflict');if(!seen[r.bill]){seen[r.bill]=j;add.push([r.bill,j]);}});
 if(add.length){
    var start=sh.getLastRow()+1;
    v115Capacity_(sh,start+add.length-1);
    sh.getRange(start,1,add.length,2).setValues(add);
 }
 var ids=Object.keys(seen),refs=v119RefsLocked_(ss,ids,p.legacy119);
 if(p.only119===true&&incoming.length===1)return {ok:true,bill:incoming[0].bill,sequence:refs[incoming[0].bill]};
 return {ok:true,refs119:refs,categories:cats,receipts:ids.map(function(k){return JSON.parse(seen[k]);})};
 }finally{lock.releaseLock();}
}

function v96Business_(p){
 var a=cb83Account_,admin=a.id==='USR-923B8656'&&a.email==='csc.kaitsatnam@gmail.com', lock=LockService.getScriptLock();lock.waitLock(10000);
 try{
 var props=PropertiesService.getScriptProperties(),master=SpreadsheetApp.openById(SPREADSHEET_ID),book=SpreadsheetApp.openById(a.book);
 function sheet(ss,n){var sh=ss.getSheetByName(n);if(!sh){sh=ss.insertSheet(n);sh.appendRow(['ID','JSON']);}return sh;}
 function rows(sh){return sh&&sh.getLastRow()>1?sh.getRange(2,1,sh.getLastRow()-1,2).getValues().map(function(r){return JSON.parse(r[1]);}):[];}
 function save(sh,x){var f=sh.getLastRow()>1?sh.getRange(2,1,sh.getLastRow()-1,1).createTextFinder(x.id).matchEntireCell(true).findNext():null;if(f)sh.getRange(f.getRow(),2).setValue(JSON.stringify(x));else sh.appendRow([x.id,JSON.stringify(x)]);}
 function str(x,n){if(typeof x!=='string'||x.length>n)throw Error('Invalid text');return x.trim();}
 function id(x){if(!/^[a-f0-9-]{36}$/i.test(x))throw Error('Invalid ID');return x;}
 var apps=p.op==='add'?sheet(book,'Applications_V96'):book.getSheetByName('Applications_V96'),tickets=p.op==='ticket'?sheet(master,'Support_V96'):master.getSheetByName('Support_V96'),statuses=['Pending','Under Process','Completed','Rejected','Delivered'];
 if(p.op==='add'){var x={id:id(p.id),name:str(p.name,120),service:str(p.service,160),ref:str(p.ref,160),status:'Pending',date:new Date().toISOString(),mobile:p.mobile?str(p.mobile,20):'',due:p.due?v112CalendarDate_(p.due):'',govFee:p.govFee==null?0:v111Paise_(p.govFee,true),serviceFee:p.serviceFee==null?0:v111Paise_(p.serviceFee,true),note:str(p.note||'',400)};if(x.govFee<0||x.serviceFee<0||x.mobile&&!/^\d{10}$/.test(x.mobile))throw Error('Invalid fees or mobile');if(!x.name||!x.service)throw Error('Required fields');if(!rows(apps).some(function(y){return y.id===x.id;}))save(apps,x);}
 else if(p.op==='status'){var x=rows(apps).find(function(y){return y.id===p.id;});if(!x||statuses.indexOf(p.status)<0)throw Error('Invalid application');x.status=p.status;save(apps,x);}
 else if(p.op==='ticket'){var x={id:id(p.id),owner:a.id,message:str(p.message,1500),status:'Open'};if(!x.message)throw Error('Empty ticket');if(!rows(tickets).some(function(y){return y.id===x.id;}))save(tickets,x);}
 else if(p.op==='news'){if(!admin)throw Error('Admin required');props.setProperty('V96_NEWS',str(p.news,1500));}
 else if(p.op==='inbox'||p.op==='close'){if(!admin)throw Error('Admin required');if(p.op==='close'){var x=rows(tickets).find(function(y){return y.id===p.id;});if(!x)throw Error('Ticket not found');x.status='Closed';save(tickets,x);}return {ok:true,tickets:rows(tickets)};}
 else if(p.op!=='list')throw Error('Invalid operation');
 return {ok:true,apps:rows(apps),tickets:rows(tickets).filter(function(x){return x.owner===a.id;}),news:props.getProperty('V96_NEWS')||''};
 }finally{lock.releaseLock();}
}

// Receipt numbers are issued under the same script lock as checkout and receipt sync.
// Columns A/B stay compatible with V97. C stores the printed JSK number and never
// moves when another device syncs an older bill. No changes to receipt JSON or IDs.
function v119BillLabel_(n){return 'JSK-'+String(n).padStart(4,'0');}
function v119LegacyMax_(x){
  if(x==null)return 0;
  if(!Number.isSafeInteger(x)||x<0||x>99999999)throw Error('Check legacy receipt numbers.');
  return x;
}
function v119RefsLocked_(ss,ids,legacy){
  var floor=v119LegacyMax_(legacy);
  var sh=ss.getSheetByName('Receipt_References_V97');
  var valid=function(k){return /^R93-[a-f0-9-]{36}$/i.test(k);};
  var list=ids.filter(valid);
  // A device with only pre-cloud JSK slips can sync before the first new receipt.
  // Remember its highest used number even when it sends no new receipt IDs.
  var prop=PropertiesService.getScriptProperties(),key119='JSK119_FLOOR_'+cb83Account_.book;
  var previous=v119LegacyMax_(Number(prop.getProperty(key119)||0));
  if(!sh&&!list.length){
    if(floor>previous)prop.setProperty(key119,String(floor));
    return {};
  }
  floor=Math.max(previous,floor);
  if(!sh){sh=ss.insertSheet('Receipt_References_V97');sh.hideSheet();}
  var n=sh.getLastRow();
  var data=n?sh.getRange(1,1,n,3).getValues():[];
  if(n&&(data[0][0]!=='Receipt ID'||data[0][1]!=='Sequence'||(data[0][2]&&data[0][2]!=='JSK No')))
    throw Error('Check receipt reference sheet headers.');
  var seq=Object.create(null),out=Object.create(null),used=new Set(),high=0,last=floor,extra=[];
  for(var i=1;i<n;i++){
    var id=String(data[i][0]),original=Number(data[i][1]),number=Number(data[i][2]);
    if(!valid(id)||seq[id]||!Number.isSafeInteger(original)||original<=0)throw Error('Invalid receipt reference. Check backup.');
    seq[id]=original;high=Math.max(high,original);
    if(data[i][2]!==''&&data[i][2]!=null){
      if(!Number.isSafeInteger(number)||number<=0||used.has(number))throw Error('Duplicate or invalid JSK number.');
      if(number<=floor)throw Error('Check old JSK receipts for overlapping numbers before continuing.');
      out[id]=number;used.add(number);last=Math.max(last,number);
    }
  }
  if(floor>previous)prop.setProperty(key119,String(floor));
  // Preserve available V97 sequence numbers. Legacy JSK numbers take priority.
  var fill=false;
  for(var k=1;k<n;k++){
    var prior=data[k][0],v=seq[prior];
    if(!out[prior]&&v>floor&&!used.has(v)){out[prior]=v;last=Math.max(last,v);used.add(v);fill=true;}
  }
  for(var j=1;j<n;j++){
    var key=data[j][0];
    if(!out[key]){out[key]=++last;fill=true;}
  }
  list.forEach(function(key){
    if(!out[key]){out[key]=++last;extra.push([key,++high,last]);}
  });
  if(!n){sh.getRange(1,1,1,3).setValues([['Receipt ID','Sequence','JSK No']]);n=1;}
  else if(!data[0][2]||fill){
    sh.getRange(1,3,n,1).setValues([['JSK No']].concat(data.slice(1).map(function(r){return [out[r[0]]];})));
  }
  if(extra.length){
    v115Capacity_(sh,n+extra.length);
    sh.getRange(n+1,1,extra.length,3).setValues(extra);
  }
  if(fill||extra.length)SpreadsheetApp.flush();
  return out;
}
function v119Lookup_(ss){
  var sh=ss.getSheetByName('Receipt_References_V97'),refs=Object.create(null);
  if(sh&&sh.getLastRow()>1&&sh.getRange(1,3).getValue()==='JSK No')
    sh.getRange(2,1,sh.getLastRow()-1,3).getValues().forEach(function(r){if(Number.isSafeInteger(r[2])&&r[2]>0)refs[r[0]]=r[2];});
  return refs;
}
function v97ReceiptTools_(p){
  var ss=getTargetSpreadsheet_(), lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
    var source=ss.getSheetByName('Receipt_Cloud_V93');
    var ids=source&&source.getLastRow()>1?source.getRange(2,1,source.getLastRow()-1,1).getValues().map(function(r){return r[0];}):[];
    return {ok:true,refs:v119RefsLocked_(ss,ids,p.legacy119)};
  }finally{lock.releaseLock();}
}

function v99AdminOverview_(){
 if(!cb83Account_||cb83Account_.id!=="USR-923B8656"||cb83Account_.email!=="csc.kaitsatnam@gmail.com")throw Error("Admin access denied");
 var ss=SpreadsheetApp.openById(SPREADSHEET_ID), sh=getUsersSheet_(ss), props=PropertiesService.getScriptProperties().getProperties();
 var users=sh.getLastRow()>1?sh.getRange(2,1,sh.getLastRow()-1,1).getDisplayValues():[], blocked=users.filter(function(r){return props['V93_BLOCK_'+r[0]]==='1';}).length;
 var audit=ss.getSheetByName('Admin_Audit'), logs=[], tickets=ss.getSheetByName('Support_V96'), open=0,closed=0;
 if(audit&&audit.getLastRow()>1){var n=Math.min(50,audit.getLastRow()-1);logs=audit.getRange(audit.getLastRow()-n+1,1,n,4).getDisplayValues().reverse();}
 if(tickets&&tickets.getLastRow()>1)tickets.getRange(2,2,tickets.getLastRow()-1,1).getValues().forEach(function(r){try{var x=JSON.parse(r[0]);if(x.status==='Closed')closed++;else if(x.status==='Open')open++;}catch(e){}});
 var storage=users.filter(function(r){return !!props['CB83_BOOK_'+r[0]];}).length,backupEnabled=0,backupErrors=0,bankRecent=0;
 users.forEach(function(r){try{var a=JSON.parse(props['V112_BACKUP_'+r[0]]||'null');if(a&&a.book===props['CB83_BOOK_'+r[0]]&&a.enabled){backupEnabled++;if(a.error)backupErrors++;}var b=JSON.parse(props['V107_LAST_'+r[0]+'_gmail']||'null');if(b&&b.book===props['CB83_BOOK_'+r[0]]&&Date.now()-Date.parse(b.time)<86400000)bankRecent++;}catch(e){}});
 return {ok:true,total:users.length,blocked:blocked,active:users.length-blocked,open:open,closed:closed,logs:logs,news:props.V96_NEWS||'',checked:new Date().toISOString(),storageMapped:storage,backupEnabled:backupEnabled,backupErrors:backupErrors,bankRecent:bankRecent};
}


// V102: independent, additive custom category synchronization; same per-account key as V93.
// No sheet schema changes and no category deletion from historical transactions.
function v102Categories_(p) {
  if (!cb83Account_ || !cb83Account_.id) throw Error("Authentication required");
  var incoming=p.categories===undefined?[]:p.categories;
  if(!Array.isArray(incoming)||incoming.length>100||incoming.some(function(x){return typeof x!=="string"||!x.trim()||x.length>80;})) throw Error("Invalid category list");
  var lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
    var props=PropertiesService.getScriptProperties(),key="V93_CAT_"+cb83Account_.id;
    var existing=JSON.parse(props.getProperty(key)||"[]");
    if(!Array.isArray(existing))throw Error("Invalid stored categories");
    var merged=Array.from(new Set(existing.concat(incoming)));
    if(merged.length>100||JSON.stringify(merged).length>3000)throw Error("Category storage limit reached; existing categories preserved");
    if(JSON.stringify(merged)!==JSON.stringify(existing))props.setProperty(key,JSON.stringify(merged));
    return {ok:true,categories:merged};
  }finally{lock.releaseLock();}
}


// V107 Bank Sync — account-scoped inbox, never reads Gmail in shared backend.
function v107Hash_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,String(s),Utilities.Charset.UTF_8).map(function(b){return ('0'+((b+256)%256).toString(16)).slice(-2);}).join('');
}
function v107KeyName_(id){return 'V107_GMAIL_'+id;}
function v107GmailAccount_(token){
  var m=String(token||'').match(/^v107\.(USR-[A-Z0-9]+)\.([a-f0-9]{64})$/i);
  if(!m)throw Error('Invalid Bank Sync key');
  var id=m[1].toUpperCase(),props=PropertiesService.getScriptProperties(),raw=props.getProperty(v107KeyName_(id));
  if(!raw||v93Blocked_(id))throw Error('Bank Sync key revoked or unavailable');
  var k=JSON.parse(raw);
  if(k.hash!==v107Hash_(token)||!k.book||props.getProperty('CB83_BOOK_'+id)!==k.book)throw Error('Bank Sync key revoked or unavailable');
  return {id:id,book:k.book};
}
function v107Date_(s){
  if(typeof s!=='string'||!/^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(s))throw Error('Invalid alert date');
  var d=new Date(s+'T00:00:00Z');
  if(isNaN(+d)||d.toISOString().slice(0,10)!==s||s>Utilities.formatDate(new Date(),'Asia/Kolkata','yyyy-MM-dd'))throw Error('Invalid alert date');
  return s;
}
function v107Normalize_(x,source) {
  if(!x||typeof x!=='object'||!['sms','gmail','manual'].includes(source)||x.source!==source)throw Error('Invalid alert source');
  var bank=String(x.bank||'').trim().toUpperCase(),last4=String(x.last4||''),ref=String(x.reference||'').toUpperCase(),sid=String(x.sourceId||'');
  if(!/^[A-Z][A-Z0-9 _-]{0,29}$/.test(bank)||!/^\d{4}$|^$/.test(last4)||!/^([A-Z0-9]{8,32})?$/.test(ref)||!/^[-A-Za-z0-9_:]{8,120}$/.test(sid)||!['CREDIT','DEBIT'].includes(x.direction)||!Number.isSafeInteger(x.paise)||x.paise<1||x.paise>10000000000)throw Error('Invalid bank alert fields');
  var sourceHash=v107Hash_(source+'|'+sid);
  return {id:'B107-'+sourceHash,bank:bank,date:v107Date_(x.date),direction:x.direction,paise:x.paise,last4:last4,refHash:ref?v107Hash_(ref):'',refEnd:ref.slice(-4),origins:[{type:source,hash:sourceHash}],status:'pending',created:Date.now()};
}
function v107Sheet_(create,sourceBook){
  var ss=sourceBook||getTargetSpreadsheet_(),sh=ss.getSheetByName('Bank_Sync_V107');
  if(!sh&&create){sh=ss.insertSheet('Bank_Sync_V107');sh.getRange(1,1).setValue('Bank Sync records V107');sh.hideSheet();}
  if(sh&&sh.getRange(1,1).getValue()!=='Bank Sync records V107')throw Error('Bank Sync sheet name is occupied');
  return sh;
}
function v107Records_(sh){
  var last=sh?sh.getLastRow():0;
  if(last<2)return [];
  if(last>20001)throw Error('Bank Sync inbox limit reached; contact support before importing more');
  return sh.getRange(2,1,last-1,1).getValues().map(function(r,i){
    var x=JSON.parse(r[0]);if(!x||!Array.isArray(x.origins)||!/^B107-[a-f0-9]{64}$/.test(x.id))throw Error('Bank Sync inbox damaged; restore backup');return {row:i+2,data:x};
  });
}
function v107Write_(sh,item){v115Capacity_(sh,item.row);sh.getRange(item.row,1).setValue(JSON.stringify(item.data));}
function v107Near_(a,b){
  return a.bank===b.bank&&a.direction===b.direction&&a.paise===b.paise&&(!a.last4||!b.last4||a.last4===b.last4)&&Math.abs(Date.parse(a.date)-Date.parse(b.date))<=86400000;
}
function v107Exact_(a,b){
  // Same reference, amount, direction, bank and compatible account suffix; same or adjacent alert dates.
  return !!a.refHash&&a.refHash===b.refHash&&v107Near_(a,b);
}
function v107Import_(p,source){
  if(!Array.isArray(p.items)||!p.items.length||p.items.length>30)throw Error('Import batches must contain 1–30 alerts');
  var list=p.items.map(function(x){return v107Normalize_(x,source);});
  var sh=v107Sheet_(true),records=v107Records_(sh),added=0,merged=0,repeat=0;
  list.forEach(function(x){
    if(records.some(function(a){return a.data.origins.some(function(o){return o.hash===x.origins[0].hash;});})){repeat++;return;}
    var exact=records.filter(function(a){return v107Exact_(a.data,x);});
    if(exact.length===1){
      var a=exact[0],orig=a.data;
      if(orig.origins.length>=20)throw Error('Too many alerts for one transaction; review inbox');
      // Keep first record immutable after review. Two-source auto eligibility uses exact date and masked account.
      if(orig.status==='pending'&&orig.last4&&x.last4&&orig.last4===x.last4&&orig.date===x.date&&orig.origins.some(function(o){return o.type!=='manual'&&o.type!==source;})&&source!=='manual')orig.dual=true;
      orig.origins.push(x.origins[0]);v107Write_(sh,a);merged++;
    }else{
      if(records.length>=20000)throw Error('Bank Sync inbox full');
      var item={row:records.length+2,data:x};v107Write_(sh,item);records.push(item);added++;
    }
  });
  SpreadsheetApp.flush();
  PropertiesService.getScriptProperties().setProperty('V107_LAST_'+cb83Account_.id+'_'+source,JSON.stringify({book:cb83Account_.book,time:Date.now()}));
  return {ok:true,added:added,merged:merged,repeat:repeat};
}
function v107Public_(a,records){
  var x=a.data;
  return {revision:x.revision116||0,id:x.id,bank:x.bank,date:x.date,direction:x.direction,paise:x.paise,last4:x.last4,refEnd:x.refEnd,sources:Array.from(new Set(x.origins.map(function(o){return o.type;}))),status:x.status,created:x.created,postedDate:x.postedDate||'',category:x.category||'',dual:x.dual===true,possibleDuplicate:records.some(function(b){return b.data.id!==x.id&&b.data.status!=='ignored'&&(v107Near_(x,b.data)||(x.refHash&&x.refHash===b.data.refHash));})};
}
function v107Existing_(ss,x,date,monthOverride){
  var sh=ss.getSheetByName(monthKeyToTabName_(monthOverride||date.slice(0,7))), out={exact:false,possible:false};
  if(!sh)return out;
  var header=findHeaderRow_(sh),n=sh.getLastRow()-header;
  if(n<1)return out;
  var tz=Session.getScriptTimeZone()||'Asia/Kolkata',vals=sh.getRange(header+1,1,n,Math.min(9,sh.getMaxColumns())).getValues();
  vals.forEach(function(row){
    if(row[8]==='CB80-'+x.id){out.exact=true;return;}
    var dt=row[1] instanceof Date?Utilities.formatDate(row[1],tz,'yyyy-MM-dd'):String(row[1]).slice(0,10);
    if(/^\d{4}-\d{2}-\d{2}$/.test(dt)&&Math.abs(Date.parse(dt)-Date.parse(date))<=86400000&&v102Paise_(row[x.direction==='CREDIT'?3:4])===x.paise&&String(row[6])!=='Opening Balance')out.possible=true;
  });
  return out;
}
function v109AdjacentLedger_(ss,x,date){
  var ms=Date.parse(date+'T00:00:00Z'),month=date.slice(0,7);
  if(!isFinite(ms))return false;
  var neighbours=[-1,1].map(function(d){return new Date(ms+d*86400000).toISOString().slice(0,10);}).filter(function(d){return d.slice(0,7)!==month;});
  return neighbours.some(function(d){var a=v107Existing_(ss,x,date,d.slice(0,7));return a.exact||a.possible;});
}
function v107Review_(p,records,sh,lock){
  var a=records.find(function(r){return r.data.id===p.id;}),x=a&&a.data;
  if(!x)throw Error('Bank alert not found');
  if(x.status!=='pending')return {ok:true,status:x.status};
  if((x.revision116||0)!==(p.revision||0))throw Error('Alert changed. Refresh Bank Alerts before posting.');
  // A previously attempted posting is recovered by its ledger sync ID, including lost responses.
  var ss=getTargetSpreadsheet_(),date=x.postAttemptDate||v107Date_(p.date||x.date),old=v107Existing_(ss,x,date);
  if(old.exact){var postedSheet=ss.getSheetByName(monthKeyToTabName_(date.slice(0,7)));recalculateMonthSheet_(postedSheet,findHeaderRow_(postedSheet));SpreadsheetApp.flush();cbCacheBustAll_(date.slice(0,7));x.status='posted';x.postedDate=date;x.category=x.postAttemptCategory||x.category||'General';v107Write_(sh,a);SpreadsheetApp.flush();return {ok:true,status:'posted'};}
  if(p.decision==='ignore'){
    if(x.postAttemptDate)throw Error('Posting may be incomplete. Retry with original details first.');
    x.status='ignored';v107Write_(sh,a);return {ok:true,status:'ignored'};
  }
  if(p.decision!=='post')throw Error('Unknown review action');
  var cat=String(x.postAttemptCategory||p.category||'General').trim();
  if(!cat||cat.length>100||/^[=+\-@]|[\r\n]/.test(cat))throw Error('Invalid category');
  if(x.refHash&&records.some(b=>b!==a&&x.refHash===b.data.refHash&&x.direction===b.data.direction&&x.bank===b.data.bank&&(!x.last4||!b.data.last4||x.last4===b.data.last4)&&
      (b.data.status==='posted'||b.data.postAttemptDate||b.data.transferId||b.data.category==='Existing Statement matched (V114)')))throw Error('This bank reference was already used. Check History.');
  var possible=v107Public_(a,records).possibleDuplicate||old.possible||v109AdjacentLedger_(ss,x,date);
  if(p.auto===true){
    var today=Utilities.formatDate(new Date(),'Asia/Kolkata','yyyy-MM-dd');
    if(!x.dual||!x.last4||!x.refHash||possible||date!==x.date||date.slice(0,7)!==today.slice(0,7)||x.postAttemptDate)return {ok:true,status:'pending',reason:'Manual review required'};
  }else if(possible&&p.confirmDistinct!==true)return {ok:false,code:'POSSIBLE_DUPLICATE',error:'A matching bank alert or existing ledger entry was found. Verify before adding.'};
  // Prevent silently changing a month whose closing balance has already been carried forward.
  if(ss.getSheets().some(function(s){var name=s.getName(),m=name.match(/^([A-Za-z]+)-(20\d\d)$/);if(!m)return false;var i=MONTH_NAMES_FULL.indexOf(m[1]);return i>=0&&m[2]+'-'+String(i+1).padStart(2,'0')>date.slice(0,7);}))return {ok:false,error:'A later month already exists. Reconcile historical alert manually to preserve opening balances.'};
  var desc='Bank alert — '+(x.party116?x.party116+' · ':'')+x.bank+(x.last4?' A/c •'+x.last4:'')+(x.refEnd?' Ref •'+x.refEnd:'')+' [Bank]';
  x.postAttemptDate=date;x.postAttemptCategory=cat;v107Write_(sh,a);SpreadsheetApp.flush();
  // Reuse V106 atomic ledger posting and its stable transaction marker with the same lock.
  var r=saveTransaction_({date:date,bankTime116:x.time116,description:desc,category:cat,credit:x.direction==='CREDIT'?x.paise/100:0,debit:x.direction==='DEBIT'?x.paise/100:0,cb80Id:'CB80-'+x.id},lock);
  if(!r.ok)return r;
  x.status='posted';x.postedDate=date;x.category=cat;v107Write_(sh,a);SpreadsheetApp.flush();
  return {ok:true,status:'posted'};
}
// V109: additive server-side Bank Sync filters and summaries. Existing clients
// keep the V107 response shape. No extra sheet or key is introduced.
// V110: build candidate buckets once per account inbox. Same V107 duplicate rules;
// no cached or shared cross-account data, and posting still rechecks the full inbox.
function v110BankCandidates_(records){
  var amount=Object.create(null),ref=Object.create(null);
  function key(x){return JSON.stringify([x.bank,x.direction,x.paise]);}
  records.forEach(function(a){
    var d=a.data;if(d.status==='ignored')return;
    var k=key(d);(amount[k]||(amount[k]=[])).push(a);
    if(d.refHash)(ref[d.refHash]||(ref[d.refHash]=[])).push(a);
  });
  return function(a){
    var x=a.data,group=amount[key(x)]||[],refs=x.refHash&&ref[x.refHash]||[];
    return group.concat(refs);
  };
}
function v109BankList_(records,p){
  var counts={pending:0,posted:0,ignored:0},bankMap=Object.create(null);
  var status=['pending','posted','ignored','history','all'].indexOf(p.status)>=0?p.status:'pending';
  var bank=String(p.bank||'').trim().toUpperCase().slice(0,30);
  var dir=['CREDIT','DEBIT'].indexOf(p.direction)>=0?p.direction:'';
  var search=String(p.search||'').trim().toUpperCase().slice(0,40);
  var matched=[],totals={credit:0,debit:0,count:0,possibleDuplicates:0};
  records.forEach(function(a){
    var d=a.data;
    if(Object.prototype.hasOwnProperty.call(counts,d.status))counts[d.status]++;
    bankMap[d.bank]=true;
    if(status==='history'&&d.status==='pending'||status!=='all'&&status!=='history'&&d.status!==status)return;
    if(bank&&d.bank!==bank||dir&&d.direction!==dir)return;
    if(search&&[d.bank,d.last4,d.refEnd,d.date].join(' ').toUpperCase().indexOf(search)<0)return;
    matched.push(a);
    if(d.direction==='CREDIT')totals.credit+=d.paise;
    else if(d.direction==='DEBIT')totals.debit+=d.paise;
  });
  matched.sort(function(a,b){return b.data.created-a.data.created||String(b.data.id).localeCompare(String(a.data.id));});
  var offset=Math.min(20000,Math.max(0,Math.floor(Number(p.offset)||0)));
  var candidates=v110BankCandidates_(records);
  var page=matched.slice(offset,offset+40).map(function(a){return v107Public_(a,candidates(a));});
  totals.count=matched.length;
  totals.possibleDuplicates=page.filter(function(a){return a.possibleDuplicate;}).length;
  return {v109:true,pending:counts.pending,history:counts.posted+counts.ignored,counts:counts,banks:Object.keys(bankMap).sort(),matched:matched.length,totals:totals,items:page};
}
function v107Bank_(p,action){
  // A busy read should fail promptly, not block the UI behind a write. Keep write lock unchanged.
  var lock=LockService.getScriptLock();lock.waitLock(action==='v107List'?6000:20000);
  try{
    var props=PropertiesService.getScriptProperties();
    if(action==='v107GmailIngest'){
      // Re-check inside lock to make revocation race-safe; this key grants inbox write only.
      cb83Account_=v107GmailAccount_(p.importKey);
      if(p.summary115)return v115Heartbeat_(p.summary115);
      return v107Import_(p,'gmail');
    }
    if(!cb83Account_)throw Error('Authentication required');
    if(action==='v107Key'){
      if(p.mode==='revoke'){props.deleteProperty(v107KeyName_(cb83Account_.id));return {ok:true,configured:false};}
      if(p.mode!=='create')throw Error('Unknown key action');
      var secret=(Utilities.getUuid()+Utilities.getUuid()).replace(/-/g,'');
      var key='v107.'+cb83Account_.id+'.'+secret;
      props.setProperty(v107KeyName_(cb83Account_.id),JSON.stringify({hash:v107Hash_(key),book:cb83Account_.book}));
      return {ok:true,configured:true,importKey:key};
    }
    if(action==='v107Import'){
      if(!['sms','manual'].includes(p.source))throw Error('Invalid source');
      return v107Import_(p,p.source);
    }
    var sh=v107Sheet_(false),records=v107Records_(sh);
    records=v112BankView_(getTargetSpreadsheet_(),records);
    if(action==='v107Review')return v107Review_(p,records,sh,lock);
    if(action==='v107List'){
      var last={};['sms','gmail','manual'].forEach(function(src){try{var v=JSON.parse(props.getProperty('V107_LAST_'+cb83Account_.id+'_'+src)||'null');if(v&&v.book===cb83Account_.book)last[src]=v.time;}catch(e){}});
      var configured=!!props.getProperty(v107KeyName_(cb83Account_.id));
      if(p.v109===true){var result=v109BankList_(records,p);result.ok=true;result.last=last;result.configured=configured;return result;}
      var pending=records.filter(function(a){return a.data.status==='pending';}).sort(function(a,b){return b.data.created-a.data.created;});
      var history=records.filter(function(a){return a.data.status!=='pending';}).sort(function(a,b){return b.data.created-a.data.created;});
      var offset=Math.min(20000,Math.max(0,Math.floor(Number(p.offset)||0))),view=p.view==='history'?history:pending;
      return {ok:true,last:last,configured:configured,pending:pending.length,history:history.length,items:view.slice(offset,offset+40).map(function(a){return v107Public_(a,records);})};
    }
    throw Error('Unknown Bank Sync action');
  }finally{lock.releaseLock();}
}

// V112: additive per-user event journal; never accepts a workbook ID from the client.
function v112Journal_(ss,create){
  var sh=ss.getSheetByName('Smart_V112');
  if(!sh&&create){sh=ss.insertSheet('Smart_V112');sh.getRange(1,1).setValue('Smart accounting V112');sh.hideSheet();}
  if(sh&&sh.getRange(1,1).getValue()!=='Smart accounting V112')throw Error('Smart sheet name occupied');
  return sh;
}
function v112Records_(ss){
  var sh=v112Journal_(ss,false),last=sh?sh.getLastRow():0;
  if(last>8001)throw Error('Smart journal limit reached; export and contact support.');
  if(last<2)return [];
  return sh.getRange(2,1,last-1,1).getValues().map(function(r,i){
    var x=JSON.parse(r[0]);if(!x||typeof x.id!=='string'||typeof x.type!=='string')throw Error('Invalid smart record; restore backup.');
    return {row:i+2,data:x};
  });
}
function v112Put_(ss,records,x,existing){
  if(!existing&&records.length>=8000)throw Error('Smart journal full');
  var sh=v112Journal_(ss,true),r=existing?existing.row:sh.getLastRow()+1,s=JSON.stringify(x);
  if(s.length>45000)throw Error('Smart record too large');
  sh.getRange(r,1).setValue(s);SpreadsheetApp.flush();
  if(existing)existing.data=x;else records.push({row:r,data:x});
}
function v112Id_(id){
  if(typeof id!=='string'||!/^S112-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id))throw Error('Invalid request ID');
  return id;
}
function v112Month_(m){if(typeof m!=='string'||!/^20\d{2}-(0[1-9]|1[0-2])$/.test(m))throw Error('Invalid month');return m;}
function v112CalendarDate_(s){
  if(typeof s!=='string'||!/^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(s))throw Error('Invalid date');
  var d=new Date(s+'T00:00:00Z');if(isNaN(+d)||d.toISOString().slice(0,10)!==s)throw Error('Invalid date');return s;
}
function v112LaterMonth_(ss,month){
  return ss.getSheets().some(function(s){var m=s.getName().match(/^([A-Za-z]+)-(20\d\d)$/);if(!m)return false;var i=MONTH_NAMES_FULL.indexOf(m[1]);return i>=0&&m[2]+'-'+String(i+1).padStart(2,'0')>month;});
}
function v112RowKey_(r){
  // Includes original timestamp and immutable sync marker, not the changing serial/balance.
  return JSON.stringify([r[1] instanceof Date?r[1].toISOString():String(r[1]||''),String(r[2]||''),v102Paise_(parseMoney_(r[3])),v102Paise_(parseMoney_(r[4])),String(r[6]||'General'),String(r[8]||'')]);
}
function v112LedgerRows_(ss,month){
  var sh=ss.getSheetByName(monthKeyToTabName_(v112Month_(month)));if(!sh)return {sh:null,header:0,rows:[]};
  var h=findHeaderRow_(sh),n=sh.getLastRow()-h;if(n>10000)throw Error('Month exceeds 10,000 entries');
  var count=Math.min(9,sh.getMaxColumns());
  return {sh:sh,header:h,rows:n>0?sh.getRange(h+1,1,n,count).getValues().map(function(r,i){return {r:r,row:h+1+i,key:v112RowKey_(r)};}).filter(function(a){return String(a.r[2]||'').trim()||parseMoney_(a.r[3])||parseMoney_(a.r[4]);}):[]};
}
function v112Pick_(book,idx,key){
  var r=book.rows.find(function(x){return x.row===Number(idx)&&x.key===key;});
  if(!r)throw Error('Entry changed or moved. Refresh before continuing.');
  return r;
}
function v112SystemRow_(r){
  return /opening balance|udhaar settlement/i.test(String(r[6]||''))||/\[UDH_SETTLE:/.test(String(r[2]||''))||/^CB80-(?:B107|S112|R93|C115)-/.test(String(r[8]||''));
}
function v112ActiveLinks_(records){
  var map=Object.create(null);
  records.forEach(function(a){var x=a.data;if(x.type==='link')map[x.month+'|'+x.key]=x;else if(x.type==='unlink')delete map[x.month+'|'+x.key];});
  return Object.keys(map).map(function(k){return map[k];});
}
function v112MatchedAlertMap_(records){
  var out=Object.create(null);records.forEach(function(a){var x=a.data;if(x.type==='transferMatch')x.alerts.forEach(function(id){out[id]=x.transfer;});});return out;
}
function v112BankView_(ss,records,journal){
  var map=v112MatchedAlertMap_(journal||v112Records_(ss));
  var recon=records.some(function(a){return a.data.status==='pending';})?v114ReconcileMap_(ss):Object.create(null);
  return records.map(function(a){
    if(a.data.status==='pending'&&map[a.data.id])return {row:a.row,data:Object.assign({},a.data,{status:'ignored',category:'Internal transfer (matched)',transferId:map[a.data.id]})};
    if(a.data.status==='pending'&&recon[a.data.id])return {row:a.row,data:Object.assign({},a.data,{status:'ignored',category:'Existing Statement matched (V114)'})};
    return a;
  });
}
function v112ProtectMarker_(ss,id){
  if(!id)return;
  if(v112Records_(ss).some(function(a){return a.data.type==='delete'&&a.data.status!=='restored'&&a.data.marker===id;}))throw Error('Entry is in Recycle Bin; use Restore instead of resubmitting.');
}
function v112UdhaarGuard_(ss,id,kind){
  if(/^UDH-115-/.test(id)){
    if(kind!=='settle')throw Error('Linked receipt Udhaar cannot be edited or deleted. Use payment or settlement.');
    v115CheckDue_(ss,id);
  }
  var p=v112Records_(ss).filter(function(a){return a.data.type==='partial'&&a.data.udhaarId===String(id||'');});
  if(p.some(function(a){return a.data.status!=='done';}))throw Error('Partial payment awaiting confirmation. Retry it in Smart Tools.');
  if(p.length&&kind!=='settle')throw Error('This Udhaar has partial payment history. Edit/delete blocked to protect accounting.');
}
function v112AccountData_(ss,records,history){
  var ar=v111AccountRows_(ss.getSheetByName('Accounts_V111')),snap=v111Snapshot_(ar),links=v112ActiveLinks_(records),map=Object.create(null),cache=Object.create(null);
  snap.accounts.forEach(function(a){a.linkedNet=0;a.linkedCount=0;map[a.id]=a;});
  var review=[];
  if(history){
    ar.forEach(function(move,i){
      if(move.type==='adjustment'&&move.account===history.id){
        history.rows.push({date:move.date,order:i,paise:move.paise,kind:'Adjustment',label:move.note||'Balance correction'});
      }else if(move.type==='transfer'&&(move.from===history.id||move.to===history.id)){
        var incoming=move.to===history.id;
        history.rows.push({date:move.date,order:i,kind:'Transfer',paise:incoming?move.paise:-move.paise,
          label:(incoming?'From ':'To ')+map[incoming?move.from:move.to].name});
      }
    });
    links=links.filter(function(l){return l.account===history.id;});
  }
  var zone118=links.length?(ss.getSpreadsheetTimeZone()||'Asia/Kolkata'):'';
  links.forEach(function(l){var a=map[l.account];if(!a){review.push({id:l.id,reason:'Account missing'});return;}
    var index=cache[l.month];
    if(!index){
      index=cache[l.month]=Object.create(null);
      v112LedgerRows_(ss,l.month).rows.forEach(function(z){(index[z.key]||(index[z.key]=[])).push(z);});
    }
    var r=index[l.key]||[];
    if(r.length!==1){review.push({id:l.id,month:l.month,reason:'Entry edited, missing or ambiguous'});return;}
    var row=r[0].r,d=v118Date_(row[1],zone118)[0];
    if(d<a.date){review.push({id:l.id,reason:'Before opening date'});return;}
    var amount=v102Paise_(parseMoney_(row[3]))-v102Paise_(parseMoney_(row[4]));
    a.linkedNet+=amount;a.linkedCount++;
    if(history)history.rows.push({date:d,order:ar.length+r[0].row,kind:'Linked entry',paise:amount,
      label:String(row[2]||row[6]||'Entry').slice(0,120)});
  });
  snap.accounts.forEach(function(a){a.combinedTracked=a.balance+a.linkedNet;});
  return {accounts:snap.accounts,transfers:ar.filter(function(x){return x.type==='transfer';}).slice(-100).reverse(),links:links,linkReview:review};
}
function v112Summary_(entries){
  var credit=0,debit=0,opening=0,cats=Object.create(null),days=Object.create(null),personal={credit:0,debit:0},business={credit:0,debit:0},unclassified={credit:0,debit:0};
  entries.forEach(function(x){
    var cr=v102Paise_(x.credit),dr=v102Paise_(x.debit),cat=String(x.category||'General');
    if(/opening balance/i.test(cat)||/opening balance/i.test(String(x.description||''))){opening+=cr-dr;return;}
    credit+=cr;debit+=dr;var g=cats[cat]||(cats[cat]={credit:0,debit:0,count:0});g.credit+=cr;g.debit+=dr;g.count++;
    var d=days[x.rawDate]||(days[x.rawDate]={credit:0,debit:0,cashCredit:0,cashDebit:0});d.credit+=cr;d.debit+=dr;
    if(/\[Cash\]\s*$/i.test(x.description||'')){d.cashCredit+=cr;d.cashDebit+=dr;}
    var k=/^Personal\s*[—:-]/i.test(cat)?personal:/^Business\s*[—:-]/i.test(cat)?business:unclassified;k.credit+=cr;k.debit+=dr;
  });
  return {credit:credit,debit:debit,opening:opening,net:credit-debit,categories:cats,days:days,personal:personal,business:business,unclassified:unclassified};
}
function v112RuleDate_(month,day){
  var y=Number(month.slice(0,4)),m=Number(month.slice(5,7)),max=new Date(Date.UTC(y,m,0)).getUTCDate();
  return month+'-'+String(Math.min(day,max)).padStart(2,'0');
}
function v112RecurringDrafts_(records,month,now){
  var paused=new Set(records.filter(function(a){return a.data.type==='pause';}).map(function(a){return a.data.rule;}));
  return records.filter(function(a){return a.data.type==='rule'&&!paused.has(a.data.id);}).map(function(a){var r=a.data,date=v112RuleDate_(month,r.day);return {id:r.id,name:r.name,category:r.category,direction:r.direction,paise:r.paise,date:date,mode:r.mode,start:r.start,due:date>=r.start&&date<=now,posted:records.some(function(b){return b.data.type==='recurringPost'&&b.data.rule===r.id&&b.data.month===month&&b.data.status==='done';})};});
}
function v112Partial_(ss,records,p,lock){
  var id=v112Id_(p.id),old=records.find(function(a){return a.data.id===id;}),date=v107Date_(p.date),paise=v111Paise_(p.paise,false),udhId=String(p.udhaarId||'');
  if(!udhId||udhId.length>120)throw Error('Invalid Udhaar');
  if(/^UDH-115-/.test(udhId))v115CheckDue_(ss,udhId);
  if(old&&(old.data.type!=='partial'||old.data.udhaarId!==udhId||old.data.paise!==paise||old.data.date!==date))throw Error('Request ID conflict');
  if(old&&old.data.status==='done')return {ok:true,status:'done',remaining:old.data.remaining};
  if(records.some(function(a){return a.data.type==='partial'&&a.data.udhaarId===udhId&&a.data.status!=='done'&&a.data.id!==id;}))throw Error('Retry the earlier unconfirmed payment first');
  if(v112LaterMonth_(ss,date.slice(0,7)))throw Error('Use an open accounting month; later month already exists');
  var sh=ss.getSheetByName(UDHAAR_SHEET_NAME);if(!sh||sh.getLastRow()<6)throw Error('Udhaar not found');
  var rs=sh.getRange(6,1,sh.getLastRow()-5,9).getValues(),idx=rs.findIndex(function(r){return String(r[8])===udhId;});if(idx<0)throw Error('Udhaar not found');
  var r=rs[idx],dena=parseMoney_(r[5])>0&&parseMoney_(r[4])===0,amount=v102Paise_(parseMoney_(r[dena?5:4]));
  if(String(r[6]).toLowerCase().indexOf('settled')>=0)throw Error('Already settled');
  var x=old?old.data:{id:id,type:'partial',status:'pending',udhaarId:udhId,party:v111Text_(String(r[2]),180),direction:dena?'DEBIT':'CREDIT',date:date,paise:paise,before:amount,remaining:amount-paise,at:Date.now()};
  if(!old){if(records.some(function(a){var q=a.data;return q.type==='partial'&&q.status==='done'&&q.udhaarId===udhId&&q.date===date&&q.paise===paise;})&&p.confirmDistinct!==true)return {ok:false,code:'POSSIBLE_DUPLICATE',error:'Identical partial payment already recorded. Verify before submitting another.'};if(paise>=amount)throw Error('Partial amount must be less than the balance; use Settle for final payment');v112Put_(ss,records,x,null);old=records[records.length-1];}
  if(x.direction!==(dena?'DEBIT':'CREDIT')||String(r[2])!==x.party||[x.before,x.remaining].indexOf(amount)<0)throw Error('Udhaar changed; reconcile before retry');
  var desc='Partial Udhaar '+(dena?'payment':'receipt')+' — '+x.party;
  var tx=saveTransaction_({date:date,description:desc,category:'Udhaar Settlement',credit:dena?0:paise/100,debit:dena?paise/100:0,cb80Id:'CB80-'+id},lock);
  if(!tx.ok)return tx;
  if(amount===x.before){sh.getRange(idx+6,dena?6:5).setValue(x.remaining/100);SpreadsheetApp.flush();}
  x.status='done';v112Put_(ss,records,x,old);cbCacheBustAll_(date.slice(0,7));return {ok:true,status:'done',remaining:x.remaining};
}
// Optional owner-managed weekly complete workbook copies. No copy is made by installing V112.
function v112BackupKey_(id){return 'V112_BACKUP_'+id;}
function v112BackupStatus_(a){
  var props=PropertiesService.getScriptProperties(),v=JSON.parse(props.getProperty(v112BackupKey_(a.id))||'null');
  if(!v||v.book!==a.book)v={book:a.book,enabled:false};
  return {ok:true,enabled:v.enabled===true,last:v.last||'',lastAttempt:v.lastAttempt||'',error:v.error||'',scheduleConfigured:!!props.getProperty('V112_BACKUP_TRIGGER_AT')};
}
function v112BackupPreference_(a,p){
  if(typeof p.enabled!=='boolean')throw Error('Choose enabled or disabled');
  var props=PropertiesService.getScriptProperties(),k=v112BackupKey_(a.id),v=JSON.parse(props.getProperty(k)||'null');
  if(!v||v.book!==a.book)v={book:a.book};
  v.enabled=p.enabled;props.setProperty(k,JSON.stringify(v));return v112BackupStatus_(a);
}
function v112MakeBackup_(id,book,force){
  var props=PropertiesService.getScriptProperties(),k=v112BackupKey_(id),v=JSON.parse(props.getProperty(k)||'null');
  if(props.getProperty('CB83_BOOK_'+id)!==book||props.getProperty('V93_BLOCK_'+id)==='1')throw Error('Account storage changed or disabled');
  if(!v||v.book!==book)v={book:book,enabled:false};
  if(!force&&!v.enabled)return;
  var now=Date.now();
  if(!force&&((v.last&&now-Date.parse(v.last)<7*86400000)||(v.lastAttempt&&now-Date.parse(v.lastAttempt)<86400000)))return;
  if(force&&v.lastAttempt&&now-Date.parse(v.lastAttempt)<15*60000)throw Error('Recent backup attempt; check status before retrying in 15 minutes');
  v.lastAttempt=new Date().toISOString();v.error='Backup not confirmed';props.setProperty(k,JSON.stringify(v));
  try{
    // The new spreadsheet stays private to the executing Google account. Never share it automatically.
    var copy=SpreadsheetApp.openById(book).copy('Cashbook Private Backup - '+id+' - '+Utilities.formatDate(new Date(),'Asia/Kolkata','yyyy-MM-dd HHmm'));
    v.last=v.lastAttempt;v.copyId=copy.getId();v.error='';props.setProperty(k,JSON.stringify(v));
  }catch(e){v.error='Backup not confirmed; owner should check Drive and Apps Script executions';props.setProperty(k,JSON.stringify(v));throw Error(v.error);}
}
function v112RequireOwner_(){
  var active=String(Session.getActiveUser().getEmail()||'').toLowerCase(),effective=String(Session.getEffectiveUser().getEmail()||'').toLowerCase();
  if(!active||active!==effective)throw Error('Run this setup only as the Apps Script owner.');
}
function enableSmartAutoBackup(){
  v112RequireOwner_();
  // Run manually in the main Apps Script editor as its owner; never via public bridge.
  disableSmartAutoBackup();
  ScriptApp.newTrigger('v112WeeklyBackupTick_').timeBased().everyDays(1).atHour(3).create();
  PropertiesService.getScriptProperties().setProperty('V112_BACKUP_TRIGGER_AT',new Date().toISOString());
}
function disableSmartAutoBackup(){
  v112RequireOwner_();
  ScriptApp.getProjectTriggers().filter(function(t){return ['v112WeeklyBackupTick','v112WeeklyBackupTick_'].includes(t.getHandlerFunction());}).forEach(function(t){ScriptApp.deleteTrigger(t);});
  PropertiesService.getScriptProperties().deleteProperty('V112_BACKUP_TRIGGER_AT');
}
function v112WeeklyBackupTick_(){
  var props=PropertiesService.getScriptProperties().getProperties(),now=Date.now();
  var due=Object.keys(props).filter(function(k){return /^V112_BACKUP_USR-[A-Z0-9]+$/.test(k);}).map(function(k){try{return {id:k.slice('V112_BACKUP_'.length),v:JSON.parse(props[k])};}catch(e){return null;}}).filter(function(x){return x&&x.v.enabled&&props['CB83_BOOK_'+x.id]===x.v.book&&props['V93_BLOCK_'+x.id]!=='1'&&(!x.v.last||now-Date.parse(x.v.last)>=7*86400000)&&(!x.v.lastAttempt||now-Date.parse(x.v.lastAttempt)>=86400000);});
  due.sort(function(a,b){return (Date.parse(a.v.last||'')||0)-(Date.parse(b.v.last||'')||0);});
  due.slice(0,3).forEach(function(x){var lock=LockService.getScriptLock();if(!lock.tryLock(1000))return;try{v112MakeBackup_(x.id,x.v.book,false);}catch(e){/* status recorded without sensitive details */}finally{lock.releaseLock();}});
}

function v112Smart_(p){
  if(!cb83Account_)throw Error('Authentication required');
  var lock=LockService.getScriptLock();lock.waitLock(p.op==='list'||p.op==='report'||p.op==='yearReport'||p.op==='backup'?6000:20000);
  try{
    if(p.op==='backupStatus')return v112BackupStatus_(cb83Account_);
    if(p.op==='backupPreference')return v112BackupPreference_(cb83Account_,p);
    if(p.op==='backupNow'){v112MakeBackup_(cb83Account_.id,cb83Account_.book,true);return v112BackupStatus_(cb83Account_);}
    var ss=getTargetSpreadsheet_(),op=p.op,now=Utilities.formatDate(new Date(),'Asia/Kolkata','yyyy-MM-dd');
    if(op==='report'){
      var m=v112Month_(p.month),r=getDashboardDataUncached_(m);if(!r.ok)return r;
      return {ok:true,month:m,report:v112Summary_(r.entries),entries:r.entries};
    }
    if(op==='yearReport'){
      var y=String(p.year||'');if(!/^20\d{2}$/.test(y))throw Error('Invalid year');var months=[];
      for(var i=1;i<=12;i++){var mk=y+'-'+String(i).padStart(2,'0'),res=getDashboardDataUncached_(mk);if(!res.ok)return res;months.push({month:mk,report:v112Summary_(res.entries)});}return {ok:true,months:months};
    }
    var records=v112Records_(ss);
    if(op==='backup'){
      var mo=v112Month_(p.month),rr=getDashboardDataUncached_(mo);if(!rr.ok)return rr;var udh=getUdhaarEntries_('');if(!udh.ok)return udh;
      return {ok:true,owner:cb83Account_.id,created:now,month:mo,entries:rr.entries,udhaar:udh.entries||[],smart:records.map(function(a){return a.data;}),accounts:v111AccountRows_(ss.getSheetByName('Accounts_V111')),cscDesk:v113Rows_(ss)};
    }
    if(op==='list'){
      var month=v112Month_(p.month),data=v112AccountData_(ss,records),bankRows=v112BankView_(ss,v107Records_(v107Sheet_(false)),records);
      var items=records.map(function(a){return a.data;});
      var settings=Object.create(null);items.filter(function(x){return x.type==='budget'||x.type==='due';}).forEach(function(x){settings[x.type+'|'+(x.type==='due'?x.udhaarId:x.month+'|'+x.category)]=x;});
      return {ok:true,accounts:data.accounts,transfers:data.transfers,links:data.links,linkReview:data.linkReview,
       alerts:bankRows.filter(function(a){return a.data.status==='pending'&&!a.data.postAttemptDate;}).slice(-200).map(function(a){var x=a.data;return {id:x.id,bank:x.bank,last4:x.last4,date:x.date,direction:x.direction,paise:x.paise,refEnd:x.refEnd};}),
       matchedTransfers:v112MatchedAlertMap_(records),budgets:Object.keys(settings).filter(function(k){return k.indexOf('budget|')===0&&settings[k].month===month;}).map(function(k){return settings[k];}),
       due:Object.keys(settings).filter(function(k){return k.indexOf('due|')===0;}).map(function(k){return settings[k];}),rules:v112RecurringDrafts_(records,month,now),
       partials:items.filter(function(x){return x.type==='partial';}).slice(-100).reverse(),
       history:items.filter(function(x){return ['delete','edit','dayend','recurringPost'].includes(x.type);}).slice(-100).reverse(),
       reminders:items.filter(function(x){return x.type==='reminder'&&!items.some(function(z){return z.type==='doneReminder'&&z.reminder===x.id;});}).slice(-150).reverse()};
    }
    if(op==='partial')return v112Partial_(ss,records,p,lock);
    var id=v112Id_(p.id),prior=records.find(function(a){return a.data.id===id;});
    var signature=JSON.stringify(['month','key','rowIndex','account','transfer','alerts','name','category','direction','mode','paise','day','start','rule','udhaarId','date','reminder','opening','counted','archive'].map(function(k){return p[k]===undefined?null:p[k];}).concat(p.payload?[p.payload.date,p.payload.description,p.payload.category,p.payload.credit,p.payload.debit]:[]));
    var x={id:id,type:op,at:Date.now(),signature:signature};
    if(prior&&(prior.data.type!==op||prior.data.signature&&prior.data.signature!==signature))throw Error('Request ID conflict');
    if(op==='delete'||op==='edit'){
      var month=v112Month_(p.month),book=v112LedgerRows_(ss,month);
      if(v112LaterMonth_(ss,month))throw Error('Later month exists. Review carry-forward manually before changing this month.');
      if(prior){
        if(prior.data.month!==month||prior.data.key!==p.key)throw Error('Request ID conflict');
        if(prior.data.status==='done'||prior.data.status==='restored')return {ok:true,status:prior.data.status};
        x=prior.data;
      }else{
        var a=v112Pick_(book,p.rowIndex,p.key),r=a.r;
        if(v112SystemRow_(r))throw Error('Use the original Bank Sync, receipt or Udhaar workflow for this protected entry.');
        if(v112ActiveLinks_(records).some(function(l){return l.month===month&&l.key===a.key;}))throw Error('Unlink this account entry first.');
        if(v114Values_(v114ReconcileMap_(ss)).some(function(l){return l.month===month&&l.key===a.key;}))throw Error('Unmatch the bank alert in V114 Bank Reconciliation first.');
        x.month=month;x.key=a.key;x.rowIndex=a.row;x.values=r.map(function(v){return v instanceof Date?{date:v.toISOString()}:v;});x.marker=String(r[8]||'');x.status='pending';
        if(op==='edit'){
          var tx=p.payload||{},dt=v107Date_(tx.date);if(dt.slice(0,7)!==month)throw Error('Editing across months is not supported');
          x.change={date:dt,description:v111Text_(tx.description,500),category:v111Text_(tx.category,100),credit:v111Paise_(v102Paise_(tx.credit),true),debit:v111Paise_(v102Paise_(tx.debit),true)};
          if(x.change.credit<0||x.change.debit<0||(x.change.credit>0)===(x.change.debit>0))throw Error('Exactly one positive credit/debit required');
        }
        v112Put_(ss,records,x,null);prior=records[records.length-1];
      }
      var row=book.rows.find(function(z){return z.row===x.rowIndex;});
      if(op==='delete'){
        if(row&&row.key!==x.key||!row&&book.rows.some(function(a){return a.key===x.key;}))throw Error('Entry moved after archive; inspect history before retry.');
        if(row)book.sh.getRange(x.rowIndex,1,1,Math.min(9,book.sh.getMaxColumns())).clearContent();
        recalculateMonthSheet_(book.sh,book.header);SpreadsheetApp.flush();cbCacheBustAll_(month);
      }else{
        if(!row)throw Error('Entry missing; review audit.');
        if(row.key!==x.key){
          var c=x.change,dt2=normalizeRawDate_(row.r[1],ss.getSpreadsheetTimeZone()||'Asia/Kolkata');
          if(dt2!==c.date||String(row.r[2])!==c.description||v102Paise_(parseMoney_(row.r[3]))!==c.credit||v102Paise_(parseMoney_(row.r[4]))!==c.debit||String(row.r[6])!==c.category)throw Error('Entry changed after audit; review manually.');
        }else{
          var ch=x.change,ans=saveTransaction_({rowIndex:x.rowIndex,date:ch.date,description:ch.description,category:ch.category,credit:ch.credit/100,debit:ch.debit/100},lock);
          if(!ans.ok)return ans;
        }
      }
      x.status='done';v112Put_(ss,records,x,prior);return {ok:true,status:'done'};
    }
    if(op==='restore'){
      var del=records.find(function(a){return a.data.type==='delete'&&a.data.id===p.archive;});
      if(!del||!['done','restoring','restored'].includes(del.data.status))throw Error('Delete not confirmed');
      var d=del.data;if(d.status==='restored')return {ok:true};
      if(v112LaterMonth_(ss,d.month))throw Error('Later month exists; restoring would change carried balance');
      var b=v112LedgerRows_(ss,d.month);if(!b.sh)throw Error('Original month missing');
      var marker=d.marker||'CB80-'+d.id;
      if(b.rows.some(function(a){return a.key===d.key;})&&d.status!=='restoring')throw Error('Original already exists; do not restore twice');
      if(d.status!=='restoring'){d.status='restoring';v112Put_(ss,records,d,del);}
      var found=b.rows.filter(function(a){return String(a.r[8]||'')===marker;});
      if(found.length>1)throw Error('Ambiguous restore marker');
      if(!found.length&&b.rows.some(function(a){return a.key===d.key;}))throw Error('Original already exists; do not restore twice');
      if(found.length===1){
        var fv=found[0].r,ov=d.values;if(String(fv[2])!==String(ov[2])||v102Paise_(parseMoney_(fv[3]))!==v102Paise_(parseMoney_(ov[3]))||v102Paise_(parseMoney_(fv[4]))!==v102Paise_(parseMoney_(ov[4]))||String(fv[6])!==String(ov[6])||(fv[1] instanceof Date?fv[1].toISOString():String(fv[1]||''))!==(ov[1]&&typeof ov[1]==='object'&&ov[1].date?ov[1].date:String(ov[1]||'')))throw Error('Restore marker conflict');
      }else{
        if(b.sh.getMaxColumns()<9)b.sh.insertColumnsAfter(b.sh.getMaxColumns(),9-b.sh.getMaxColumns());
        var mh=b.sh.getRange(b.header,9);if(mh.getValue()!=='CB Sync ID'){if(b.sh.getLastColumn()>=9)throw Error('Sync marker column occupied');mh.setValue('CB Sync ID');}
        var vals=d.values.map(function(v){return v&&typeof v==='object'&&v.date?new Date(v.date):v;});
        if(/^[=+@-]/.test(String(vals[2]||''))||/^[=+@-]/.test(String(vals[6]||'')))throw Error('Unsafe legacy cell; restore from backup manually');
        while(vals.length<9)vals.push('');vals[8]=marker;vals[5]=0;
        b.sh.getRange(Math.max(b.header+1,b.sh.getLastRow()+1),1,1,9).setValues([vals]);SpreadsheetApp.flush();
      }
      recalculateMonthSheet_(b.sh,b.header);SpreadsheetApp.flush();cbCacheBustAll_(d.month);d.status='restored';v112Put_(ss,records,d,del);return {ok:true};
    }
    if(op==='recurringPost'){
      var rule=records.find(function(a){return a.data.type==='rule'&&a.data.id===p.rule;}),mo=v112Month_(p.month);
      if(!rule)throw Error('Rule missing');
      var draft=v112RecurringDrafts_(records,mo,now).find(function(z){return z.id===p.rule;});
      var existing=records.find(function(a){return a.data.type==='recurringPost'&&a.data.rule===p.rule&&a.data.month===mo;});
      if(existing&&existing.data.status==='done')return {ok:true};
      if(!draft||!draft.due||v112LaterMonth_(ss,mo))throw Error('Draft is not due in an open month');
      x=existing?existing.data:{id:id,type:op,rule:p.rule,month:mo,date:draft.date,at:Date.now(),status:'pending'};
      if(!existing){
        var near=v107Existing_(ss,{id:x.id,direction:draft.direction,paise:draft.paise},draft.date);
        if(near.possible&&p.confirmDistinct!==true)return {ok:false,code:'POSSIBLE_DUPLICATE',error:'Similar existing statement entry. Review before posting.'};
        v112Put_(ss,records,x,null);existing=records[records.length-1];
      }
      var rr=saveTransaction_({date:draft.date,description:draft.name+' ['+draft.mode+']',category:draft.category,credit:draft.direction==='CREDIT'?draft.paise/100:0,debit:draft.direction==='DEBIT'?draft.paise/100:0,cb80Id:'CB80-'+x.id},lock);
      if(!rr.ok)return rr;x.status='done';v112Put_(ss,records,x,existing);return {ok:true};
    }
    if(prior)return {ok:true,repeat:true};
    if(op==='link'||op==='unlink'){
      x.month=v112Month_(p.month);x.key=String(p.key||'');if(!x.key||x.key.length>3000)throw Error('Invalid ledger key');
      var active=v112ActiveLinks_(records).find(function(a){return a.month===x.month&&a.key===x.key;});
      if(op==='unlink'){if(!active)throw Error('Link missing');}
      else{
        if(active)throw Error('Entry already assigned');
        if(v112ActiveLinks_(records).length>=1000)throw Error('Maximum 1,000 active links');
        var bk=v112LedgerRows_(ss,x.month),entry=v112Pick_(bk,p.rowIndex,x.key),aa=v111AccountRows_(ss.getSheetByName('Accounts_V111')).find(function(a){return a.type==='account'&&a.id===p.account;});
        if(!aa||bk.rows.filter(function(a){return a.key===x.key;}).length!==1||/opening balance/i.test(String(entry.r[6])))throw Error('Account or uniquely identifiable ledger row required');
        if(normalizeRawDate_(entry.r[1],ss.getSpreadsheetTimeZone()||'Asia/Kolkata')<aa.date)throw Error('Before account opening date');
        x.account=aa.id;x.description=String(entry.r[2]).slice(0,180);
      }
    }else if(op==='transferMatch'){
      var ar=v111AccountRows_(ss.getSheetByName('Accounts_V111')),tr=ar.find(function(a){return a.type==='transfer'&&a.id===p.transfer;});
      if(!tr||!Array.isArray(p.alerts)||!p.alerts.length||p.alerts.length>2||new Set(p.alerts).size!==p.alerts.length)throw Error('Select a transfer and one or two bank alerts');
      var used=v112MatchedAlertMap_(records),recon=v114ReconcileMap_(ss),br=v107Records_(v107Sheet_(false)),directions=new Set();
      records.filter(function(a){return a.data.type==='transferMatch'&&a.data.transfer===tr.id;}).forEach(function(a){a.data.alerts.forEach(function(i){var rec=br.find(function(z){return z.data.id===i;});if(rec)directions.add(rec.data.direction);});});
      p.alerts.forEach(function(i){var rec=br.find(function(a){return a.data.id===i;}),a=rec&&rec.data;
        if(!a||a.status!=='pending'||a.postAttemptDate||used[i]||recon[i]||directions.has(a.direction)||a.date!==tr.date||a.paise!==tr.paise)throw Error('Alert is posted, matched, ambiguous or does not match transfer');
        var acc=ar.find(function(z){return z.id===(a.direction==='CREDIT'?tr.to:tr.from);});
        if(!acc||acc.kind!=='bank'||!a.last4||a.bank!==acc.bank||a.last4!==acc.last4)throw Error('Bank account suffix does not match transfer');
        directions.add(a.direction);
      });x.transfer=tr.id;x.alerts=p.alerts.slice();
    }else if(op==='rule'){
      x.name=v111Text_(p.name,120);x.category=v111Text_(p.category,80);x.direction=p.direction;x.mode=p.mode;x.paise=v111Paise_(p.paise,false);x.day=Number(p.day);x.start=v112CalendarDate_(p.start);
      if(!['CREDIT','DEBIT'].includes(x.direction)||!['Cash','Bank','UPI'].includes(x.mode)||!Number.isInteger(x.day)||x.day<1||x.day>31)throw Error('Invalid recurring rule');
    }else if(op==='pause'){
      if(!records.some(function(a){return a.data.type==='rule'&&a.data.id===p.rule;}))throw Error('Rule missing');if(records.some(function(a){return a.data.type==='recurringPost'&&a.data.rule===p.rule&&a.data.status==='pending';}))throw Error('Finish the unconfirmed recurring payment first');x.rule=p.rule;
    }else if(op==='budget'){
      x.month=v112Month_(p.month);x.category=v111Text_(p.category,80);x.paise=v111Paise_(p.paise,false);
    }else if(op==='due'){
      x.udhaarId=String(p.udhaarId||'');x.date=v112CalendarDate_(p.date);
      if(!(getUdhaarEntries_('').entries||[]).some(function(a){return a.id===x.udhaarId&&!a.settled;}))throw Error('Pending Udhaar not found');
    }else if(op==='reminder'){
      x.name=v111Text_(p.name,160);x.date=v112CalendarDate_(p.date);
    }else if(op==='doneReminder'){
      if(!records.some(function(a){return a.data.type==='reminder'&&a.data.id===p.reminder;}))throw Error('Reminder missing');x.reminder=p.reminder;
    }else if(op==='dayend'){
      x.date=v107Date_(p.date);x.opening=v111Paise_(p.opening,true);x.counted=v111Paise_(p.counted,true);
      var rpt=getDashboardDataUncached_(x.date.slice(0,7));if(!rpt.ok)return rpt;
      var day=v112Summary_(rpt.entries).days[x.date]||{cashCredit:0,cashDebit:0};x.expected=x.opening+day.cashCredit-day.cashDebit;x.difference=x.counted-x.expected;
    }else throw Error('Unknown Smart action');
    v112Put_(ss,records,x,null);return {ok:true};
  }finally{lock.releaseLock();}
}

// V113: session revocation, confirmation-only sync checks and independent CSC directory.
// Never return raw session tokens, raw receipt records, or another account's customer data.
function v113EpochKey_(id){return 'V113_SESSION_EPOCH_'+id;}
function v113Epoch_(id){return PropertiesService.getScriptProperties().getProperty(v113EpochKey_(id))||'';}
function v113Security_(p){
  if(!cb83Account_)throw Error('Authentication required');
  if(p.op==='status')return {ok:true,version:'119.0.0',revocation:true};
  if(p.op!=='revokeOthers')throw Error('Unknown security action');
  var lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
    var a=cb83Session_(p.sessionToken);if(a.id!==cb83Account_.id||a.book!==cb83Account_.book)throw Error('Account changed');
    var epoch=Utilities.getUuid(),props=PropertiesService.getScriptProperties();
    props.setProperty(v113EpochKey_(a.id),epoch);a.v113Epoch=epoch;
    // Keep only the requesting session valid; cached tokens from all other devices fail thereafter.
    CacheService.getScriptCache().put('CB83_SESSION_'+p.sessionToken,JSON.stringify(a),21600);
    return {ok:true};
  }finally{lock.releaseLock();}
}
function v113MainPayload_(item){
  if(!item||!/^CB80-[a-zA-Z0-9-]{10,80}$/.test(item.id)||item.kind!=='main')throw Error('Invalid pending ID');
  var p=item.payload||{},date=v112CalendarDate_(p.date);
  if(p.rowIndex||v112CalendarDate_(date)>Utilities.formatDate(new Date(),'Asia/Kolkata','yyyy-MM-dd'))throw Error('Only dated new entries can be retried');
  var cr=p.credit===''?0:Number(p.credit||0),dr=p.debit===''?0:Number(p.debit||0);
  if(!Number.isFinite(cr)||!Number.isFinite(dr)||cr<0||dr<0||(cr>0)===(dr>0)||Math.abs(cr*100-Math.round(cr*100))>1e-6||Math.abs(dr*100-Math.round(dr*100))>1e-6||Math.max(cr,dr)>100000000)throw Error('Invalid amount');
  return {date:date,description:v111Text_(p.description,500),category:v111Text_(p.category,100),credit:cr,debit:dr,cb80Id:item.id};
}
function v113Sync_(p){
  if(!cb83Account_)throw Error('Authentication required');
  if(p.op==='check'){
    // Original marker-only confirmation is retained for legacy/udhaar. No record is ever created by check.
    if(!Array.isArray(p.items)||p.items.length>20)throw Error('Invalid batch');
    return cb80Confirm_(p.items);
  }
  if(p.op!=='retry')throw Error('Unknown sync action');
  var tx=v113MainPayload_(p.item),month=tx.date.slice(0,7),lock=LockService.getScriptLock();lock.waitLock(15000);
  try{
    // Recheck session underneath the lock so revocation cannot race a retry.
    var a=cb83Session_(p.sessionToken);if(a.id!==cb83Account_.id||a.book!==cb83Account_.book)throw Error('Account changed');
    var ss=getTargetSpreadsheet_(),book=v112LedgerRows_(ss,month),rows=book.rows;
    var existing=rows.filter(function(x){return String(x.r[8]||'')===tx.cb80Id;});
    if(existing.length>1)throw Error('Duplicate marker: inspect Sheet');
    if(existing.length){
      var r=existing[0].r;
      if(normalizeRawDate_(r[1],ss.getSpreadsheetTimeZone()||'Asia/Kolkata')!==tx.date||String(r[2])!==tx.description||String(r[6])!==tx.category||v102Paise_(parseMoney_(r[3]))!==v102Paise_(tx.credit)||v102Paise_(parseMoney_(r[4]))!==v102Paise_(tx.debit))throw Error('Existing entry differs; do not replay');
      recalculateMonthSheet_(book.sh,book.header);SpreadsheetApp.flush();cbCacheBustAll_(month);return {ok:true,status:'confirmed',id:tx.cb80Id};
    }
    v112ProtectMarker_(ss,tx.cb80Id);
    if(v112LaterMonth_(ss,month))return {ok:false,code:'CLOSED_MONTH',error:'Later month exists. Review carry-forward manually.'};
    var direction=tx.credit?'CREDIT':'DEBIT',amount=v102Paise_(tx.credit||tx.debit);
    var possible=v107Existing_(ss,{id:tx.cb80Id,direction:direction,paise:amount},tx.date);
    if((possible.possible||v109AdjacentLedger_(ss,{id:tx.cb80Id,direction:direction,paise:amount},tx.date))&&p.confirmDistinct!==true)return {ok:false,code:'POSSIBLE_DUPLICATE',error:'Similar transaction already exists. Verify Statement before replay.'};
    var out=saveTransaction_(tx,lock);if(!out.ok)return out;
    return {ok:true,status:'confirmed',id:tx.cb80Id,month:month};
  }finally{lock.releaseLock();}
}
function v113Today_(){return Utilities.formatDate(new Date(),'Asia/Kolkata','yyyy-MM-dd');}
function v113Id_(x){if(typeof x!=='string'||!/^D113-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(x))throw Error('Invalid request ID');return x;}
function v113Text_(x,n,optional){
  if(x==null&&optional)return '';if(typeof x!=='string'||x.length>n||/[\x00-\x1f\x7f]/.test(x))throw Error('Invalid text');
  x=x.trim();if(!optional&&!x)throw Error('Required field');return x;
}
function v113Fee_(v){if(!Number.isSafeInteger(v)||v<0||v>10000000000)throw Error('Invalid fee');return v;}
function v113Rows_(ss){
  var sh=ss.getSheetByName('CSC_V113');if(!sh)return [];
  if(sh.getRange(1,1).getValue()!=='CSC desk journal V113')throw Error('CSC sheet name occupied');
  var n=sh.getLastRow()-1;if(n>5000)throw Error('CSC journal limit reached; export and contact support');
  return n<=0?[]:sh.getRange(2,1,n,1).getValues().map(function(r){var x=JSON.parse(r[0]);if(!x||typeof x.id!=='string'||typeof x.type!=='string')throw Error('CSC journal damaged');return x;});
}
function v113Append_(ss,rows,event){
  if(rows.length>=5000)throw Error('CSC journal full; export and contact support');
  var sh=ss.getSheetByName('CSC_V113');if(!sh){sh=ss.insertSheet('CSC_V113');sh.getRange(1,1).setValue('CSC desk journal V113');sh.hideSheet();}
  var j=JSON.stringify(event);if(j.length>10000)throw Error('CSC record too large');
  var next=sh.getLastRow()+1;v115Capacity_(sh,next);sh.getRange(next,1).setValue(j);SpreadsheetApp.flush();
}
function v113State_(rows){
  var s={customers:Object.create(null),appointments:Object.create(null),tokens:Object.create(null),deadlines:Object.create(null),links:Object.create(null),costs:Object.create(null)};
  rows.forEach(function(r){
    if(r.type==='customer')s.customers[r.key]=r;
    if(r.type==='appointment')s.appointments[r.key]=r;
    if(r.type==='token')s.tokens[r.key]=r;
    if(r.type==='deadline')s.deadlines[r.key]=r;
    if(r.type==='link')s.links[r.kind+'|'+r.ref]=r;
    if(r.type==='unlink')delete s.links[r.kind+'|'+r.ref];
    if(r.type==='cost')s.costs[r.ref]=r;
  });return s;
}
function v113JsonRows_(ss,name){
  var sh=ss.getSheetByName(name);if(!sh||sh.getLastRow()<2)return [];
  if(sh.getLastRow()>10001)throw Error('Source record limit exceeded');
  return sh.getRange(2,1,sh.getLastRow()-1,2).getValues().map(function(r){var x=JSON.parse(r[1]);if(!x||typeof x!=='object')throw Error('Source record damaged');return x;});
}
function v113Sources_(ss,kind){
  if(kind==='work')return v113JsonRows_(ss,'Applications_V96').map(function(x){return {ref:String(x.id),name:String(x.name||''),mobile:String(x.mobile||''),label:String(x.service||''),date:String(x.date||'').slice(0,10),status:String(x.status||''),govFee:Number(x.govFee)||0,serviceFee:Number(x.serviceFee)||0};});
  if(kind==='receipt')return v113JsonRows_(ss,'Receipt_Cloud_V93').filter(function(x){return x.bill&&x.fields;}).map(function(x){return {ref:String(x.bill),name:String(x.fields.cbV55RecCust||''),mobile:String(x.fields.cbV63Mobile||''),label:'CSC receipt',date:String(x.date||'').slice(0,25),status:'Saved receipt'};});
  if(kind==='udhaar'){
    var sh=ss.getSheetByName(UDHAAR_SHEET_NAME);if(!sh||sh.getLastRow()<6)return [];
    if(sh.getLastRow()>10005)throw Error('Udhaar source limit exceeded');
    return sh.getRange(6,1,sh.getLastRow()-5,9).getValues().filter(function(r){return !!r[8];}).map(function(r){return {ref:String(r[8]),name:String(r[2]||''),mobile:'',label:parseMoney_(r[4])>0?'Lena':'Dena',date:normalizeRawDate_(r[1],ss.getSpreadsheetTimeZone()||'Asia/Kolkata'),status:String(r[6]||''),remaining:v102Paise_(parseMoney_(r[4])+parseMoney_(r[5]))};});
  }
  throw Error('Invalid source');
}
function v113Page_(items,offset){
  var start=Math.max(0,Math.min(10000,Number.isInteger(offset)?offset:0));return {items:items.slice(start,start+40),total:items.length,offset:start};
}
function v113Desk_(p){
  if(!cb83Account_)throw Error('Authentication required');
  var lock=LockService.getScriptLock();lock.waitLock(['list','detail','sources'].includes(p.op)?6000:15000);
  try{
    var ss=getTargetSpreadsheet_(),rows=v113Rows_(ss),s=v113State_(rows),today=v113Today_(),op=p.op;
    var vals=function(x){return Object.keys(x).map(function(k){return x[k];});};
    var customer=function(id){var c=s.customers[id];if(!c)throw Error('Customer not found');return c;};
    if(op==='list'){
      var q=v113Text_(p.q||'',100,true).toLowerCase(),kind=p.kind||'customers';
      if(!['customers','appointments','tokens','deadlines'].includes(kind))throw Error('Invalid list');
      var list=vals(s[kind]).filter(function(x){return !q||[x.name,x.mobile,x.label,x.note,x.date,x.number,s.customers[x.customer]?.name].join(' ').toLowerCase().includes(q);});
      list.sort(function(a,b){return kind==='customers'?a.name.localeCompare(b.name):String(a.date).localeCompare(String(b.date))||(a.number||0)-(b.number||0)||(a.time||'').localeCompare(b.time||'');});
      return Object.assign({ok:true,today:today,counts:{customers:vals(s.customers).filter(function(x){return !x.archived;}).length,appointments:vals(s.appointments).filter(function(x){return x.status==='Scheduled'&&x.date<=today;}).length,tokens:vals(s.tokens).filter(function(x){return x.date===today&&['Waiting','Serving'].includes(x.status);}).length,deadlines:vals(s.deadlines).filter(function(x){return x.status==='Open'&&x.date<=today;}).length}},v113Page_(list.map(function(x){return x.customer?Object.assign({},x,{customerName:s.customers[x.customer]?.name||'Customer'}):x;}),p.offset));
    }
    if(op==='sources'){
      customer(p.customer);var q1=v113Text_(p.q||'',100,true).toLowerCase();
      var data=v113Sources_(ss,p.kind).filter(function(x){return (!s.links[p.kind+'|'+x.ref]||s.links[p.kind+'|'+x.ref].customer===p.customer)&&(!q1||[x.ref,x.name,x.mobile,x.label].join(' ').toLowerCase().includes(q1));});
      return Object.assign({ok:true},v113Page_(data,p.offset));
    }
    if(op==='detail'){
      var c=customer(p.customer),links=vals(s.links).filter(function(x){return x.customer===c.key;}),source={};
      var details=links.slice(-100).reverse().map(function(l){if(!source[l.kind])source[l.kind]=v113Sources_(ss,l.kind);var x=source[l.kind].find(function(x){return x.ref===l.ref;});return {kind:l.kind,ref:l.ref,data:x||null,cost:s.costs[l.ref]&&l.kind==='work'?s.costs[l.ref]:null};});
      return {ok:true,customer:c,links:details,linkCount:links.length,appointments:vals(s.appointments).filter(function(x){return x.customer===c.key;}).slice(-40),tokens:vals(s.tokens).filter(function(x){return x.customer===c.key;}).slice(-40)};
    }
    var id=v113Id_(p.id),prior=rows.find(function(x){return x.id===id;}),signature=JSON.stringify(['key','rev','name','mobile','note','archived','customer','date','time','label','status','kind','ref','collected','govPaid','directCost'].map(function(k){return p[k]===undefined?null:p[k];}));
    if(prior){if(prior.type!==op||prior.signature!==signature)throw Error('Request ID conflict');return {ok:true,repeat:true,key:prior.key,number:prior.number};}
    var e={id:id,type:op,signature:signature,at:Date.now()};
    function revision(map){var original=p.key&&map[p.key];if(p.key&&(!original||original.id!==p.rev))throw Error('Record changed; refresh before saving');e.key=original?original.key:id;return original;}
    if(op==='customer'){
      var old=revision(s.customers);e.name=v113Text_(p.name,120);e.mobile=v113Text_(p.mobile||'',10,true);e.note=v113Text_(p.note||'',500,true);e.archived=p.archived===true;
      if(e.mobile&&!/^\d{10}$/.test(e.mobile))throw Error('Enter 10-digit mobile');
      if(e.mobile&&vals(s.customers).some(function(x){return x.key!==e.key&&!x.archived&&x.mobile===e.mobile;})&&!e.archived)throw Error('Mobile already belongs to an active customer');
      if(!old&&vals(s.customers).length>=1000)throw Error('Customer limit reached');
    }else if(['appointment','token','deadline'].includes(op)){
      var map=op==='appointment'?s.appointments:op==='token'?s.tokens:s.deadlines,old1=revision(map);
      e.date=v112CalendarDate_(p.date);e.label=v113Text_(p.label,160);e.note=v113Text_(p.note||'',300,true);
      var statuses=op==='appointment'?['Scheduled','Completed','Cancelled']:op==='token'?['Waiting','Serving','Completed','Cancelled']:['Open','Done','Cancelled'];
      e.status=p.status||statuses[0];if(!statuses.includes(e.status))throw Error('Invalid status');
      if(op!=='deadline'){var c1=customer(p.customer);if(c1.archived&&!old1)throw Error('Customer archived');e.customer=c1.key;}
      if(op==='appointment'){e.time=v113Text_(p.time,5);if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time))throw Error('Invalid appointment time (IST)');if(e.status==='Scheduled'&&vals(map).some(function(x){return x.key!==e.key&&x.date===e.date&&x.time===e.time&&x.status==='Scheduled';}))throw Error('Appointment slot already booked');}
      if(op==='token'){
        if(old1){if(old1.date!==e.date||old1.customer!==e.customer)throw Error('Token identity cannot change');e.number=old1.number;}
        else{if(e.date!==today||e.status!=='Waiting')throw Error('New token must be today and waiting');e.number=1+vals(map).filter(function(x){return x.date===today;}).reduce(function(n,x){return Math.max(n,x.number);},0);}
      }
    }else if(op==='link'||op==='unlink'){
      var c2=customer(p.customer);if(c2.archived&&op==='link')throw Error('Customer archived');
      e.customer=c2.key;e.kind=p.kind;e.ref=v113Text_(p.ref,160);
      if(!['work','receipt','udhaar'].includes(e.kind))throw Error('Invalid source');
      var current=s.links[e.kind+'|'+e.ref];if(op==='link'){
        if(current)throw Error('Already linked; unlink first');
        if(vals(s.links).filter(function(x){return x.customer===c2.key;}).length>=100)throw Error('Customer link limit is 100');
        if(v113Sources_(ss,e.kind).filter(function(x){return x.ref===e.ref;}).length!==1)throw Error('Source missing or ambiguous');
      }else if(!current||current.customer!==c2.key)throw Error('Link missing');
    }else if(op==='cost'){
      e.ref=v113Text_(p.ref,160);var link=s.links['work|'+e.ref];if(!link||link.customer!==p.customer)throw Error('Link work to customer first');
      if(s.costs[e.ref]&&s.costs[e.ref].id!==p.rev)throw Error('Fee details changed; refresh');
      if(!v113Sources_(ss,'work').some(function(x){return x.ref===e.ref;}))throw Error('Work missing');
      e.collected=v113Fee_(p.collected);e.govPaid=v113Fee_(p.govPaid);e.directCost=v113Fee_(p.directCost);
    }else throw Error('Unknown CSC action');
    v113Append_(ss,rows,e);return {ok:true,key:e.key,number:e.number};
  }finally{lock.releaseLock();}
}

// V111 account movement register. Separate from monthly ledger; never posts income or expenses.
// User-configured balances are not bank-verified and are not silently inferred from past ledgers.
// V115. All books are derived from the verified session. A Gmail import key
// can report aggregate counters only, never read any user record.
function v115Heartbeat_(stats) {
  var x={at:Date.now()};
  ['scanned','recognized','added','merged','repeat','empty','unmatched','unsupported'].forEach(function(k){
    x[k]=v114Int_(stats[k],0,1000);
  });
  if(x.recognized+x.empty+x.unmatched+x.unsupported!==x.scanned||x.added+x.merged+x.repeat!==x.recognized)throw Error('Invalid Gmail counters');
  PropertiesService.getScriptProperties().setProperty('GMAIL_RUN_115_'+cb83Account_.id,JSON.stringify(x));
  return {ok:true};
}
function v115Capacity_(sh,row){
  if(!sh.getMaxRows)return;
  var limit=sh.getMaxRows();if(row>limit)sh.insertRowsAfter(limit,Math.max(100,row-limit));
}
function v115Journal_(ss){return v114Journal_(ss,'Checkout_V115','Cashbook checkout V115');}
function v115Bill_(p){
  var uuid=String(p.uuid||'');
  if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(uuid))throw Error('Invalid receipt ID');
  var party=v113Text_(p.party,120),mobile=v113Text_(p.mobile||'',10,true);
  if(/^[=+@-]/.test(party)||mobile&&!/^\d{10}$/.test(mobile))throw Error('Check name and 10 digit mobile');
  if(!Array.isArray(p.lines)||!p.lines.length||p.lines.length>100)throw Error('Confirm 1 to 100 services');
  var gross=0,lines=p.lines.map(function(l){
    var item={name:v113Text_(l.name,120),qty:v114Int_(l.qty,1,100000),rate:v113Fee_(l.rate)};
    gross=v113Fee_(gross+item.qty*item.rate);return item;
  });
  var discount=v113Fee_(p.discount),total=gross-discount,cash=v113Fee_(p.cash),upi=v113Fee_(p.upi),due=total-cash-upi;
  if(total<=0||due<0||due!==p.due)throw Error('Payment or discount does not match the bill');
  var client=p.customer==='new'?'new':p.customer?v113Id_(p.customer):'';
  var f={cbV55RecCust:party,cbV55RecAmt:(gross/100).toFixed(2),cbV55RecWork:lines.map(function(l){return l.name+' × '+l.qty;}).join('; '),
    cbV63Mobile:mobile,cbV63Utr:v113Text_(p.utr||'',80,true),cbV63Txn:v113Text_(p.txn||'',80,true),cbV63Fee:'0',
    cbV55RecMode:[cash?'Cash '+(cash/100).toFixed(2):'',upi?'UPI '+(upi/100).toFixed(2):'',due?'Due '+(due/100).toFixed(2):''].filter(Boolean).join(' / '),
    cb70Discount:(discount/100).toFixed(2),v92Address:v113Text_(p.address||'',350,true),v87Lines:JSON.stringify(lines)};
  return {uuid:uuid,date:v112CalendarDate_(p.date),fields:f,cash:cash,upi:upi,due:due,total:total,customer:client};
}
function v115Checkout_(ss,p,lock){
  var j=v115Journal_(ss),b=v115Bill_(p),id='J114-'+b.uuid,bill='R93-'+b.uuid,uid='UDH-115-'+b.uuid,
      signature=JSON.stringify(b),at=Date.now(),month=b.date.slice(0,7);
  var old=j.rows.findIndex(function(e){return e.id===id;}),record=j.rows[old];
  if(record&&record.signature!==signature)throw Error('This request already has different details. Open Pending checkouts.');
  var receipt={bill:bill,date:new Date(record?record.at:at).toISOString(),fields:b.fields,checkout:{cash:b.cash,upi:b.upi,due:b.due}};
  var sequence,legacy=v119LegacyMax_(p.legacy119);
  function result(){
    if(!sequence){
      var list=ss.getSheetByName('Receipt_Cloud_V93');
      var ids=list&&list.getLastRow()>1?list.getRange(2,1,list.getLastRow()-1,1).getValues().map(function(a){return a[0];}):[];
      sequence=v119RefsLocked_(ss,ids.concat(bill),legacy)[bill];
    }
    return {ok:true,receipt:receipt,sequence:sequence,customer:record.customer||'',date:b.date};
  }
  if(record&&record.status==='done')return result();
  if(!record&&b.date!==v113Today_())throw Error('Use today’s date for a new checkout. Check the phone clock.');
  if(v112LaterMonth_(ss,month))throw Error('Later ledger already exists. Check opening balances before posting.');
  if(signature.length>10800||JSON.stringify(receipt).length>19500)throw Error('Bill too long. Use shorter service names.');
  var book=v112LedgerRows_(ss,month),f=b.fields,who=f.cbV55RecCust,label='R-'+b.uuid.replace(/-/g,'').slice(0,12).toUpperCase();
  var cloud=ss.getSheetByName('Receipt_Cloud_V93'),json=JSON.stringify(receipt);
  if(cloud&&cloud.getRange(1,1).getValue()!=='Receipt ID')throw Error('Check cloud receipt sheet before checkout');
  var cloudRows=cloud&&cloud.getLastRow()>1?cloud.getRange(2,1,cloud.getLastRow()-1,2).getValues():[];
  var previous=cloudRows.filter(function(r){return r[0]===bill;});
  if(!previous.length&&cloud&&cloud.getLastRow()>=10001)throw Error('Receipt history limit. Export and review before saving.');
  if(previous.length&&(!record||previous.length!==1||previous[0][1]!==json))throw Error('Receipt already exists with other details');
  var desk=b.customer?v113Rows_(ss):[],s=v113State_(desk),client=b.customer==='new'?'D113-'+b.uuid:b.customer,person=s.customers[client];
  if(client){
    if(b.customer==='new'&&!person){
      if(v114Values_(s.customers).length>=1000)throw Error('Customer limit reached');
      if(f.cbV63Mobile&&v114Values_(s.customers).some(function(c){return !c.archived&&c.mobile===f.cbV63Mobile;}))throw Error('This number is already saved. Select the customer first.');
    }else if(!person||person.archived||person.name!==who||person.mobile!==f.cbV63Mobile)throw Error('Customer details changed. Please reselect.');
    if(desk.length+3>5000||v114Values_(s.links).filter(function(l){return l.customer===client&&l.ref!==bill&&l.ref!==uid;}).length+(b.due?2:1)>100)throw Error('Customer link limit reached');
  }
  if(!record){
    var same=j.rows.some(function(x){return x.date===b.date&&x.party===who&&x.total===b.total;});
    var collision=book.rows.some(function(a){
      var t=a.r[1],d=t instanceof Date?Utilities.formatDate(t,'Asia/Kolkata','yyyy-MM-dd'):String(t).slice(0,10);
      var paid=v102Paise_(a.r[3]);
      return d===b.date&&paid>0&&[b.cash,b.upi,b.cash+b.upi].includes(paid)&&!/^opening balance$/i.test(a.r[6]);
    });
    if(f.cbV63Utr&&j.rows.some(function(x){return x.utr&&x.utr.toLowerCase()===f.cbV63Utr.toLowerCase();}))throw Error('This UTR already belongs to a checkout. Check history.');
    if((same||collision)&&p.confirmDistinct!==true)return {ok:false,code:'POSSIBLE_DUPLICATE',error:'A similar bill or credit exists today. Check Main Statement before confirming a separate payment.'};
    record={id:id,type:'checkout',jsk119:true,signature:signature,party:who,total:b.total,date:b.date,utr:f.cbV63Utr,at:at,status:'pending',customer:client};
    v114Append_(ss,j,record);old=j.rows.length;
  }
  // Pending checkouts from older builds must retry with the exact original description.
  sequence=v119RefsLocked_(ss,cloudRows.map(function(a){return a[0];}).concat(bill),legacy)[bill];
  if(record.jsk119)label=v119BillLabel_(sequence);
  // Each step can be repeated after a timeout, using the same immutable bill.
  function credit(mode,value){
    if(!value)return;
    var tx={date:b.date,credit:value/100,debit:0,category:'CSC Services',description:'Receipt '+label+' · '+who+' ['+mode+']',cb80Id:'CB80-C115-'+mode[0]+'-'+b.uuid};
    var r=saveTransaction_(tx,lock,true);if(!r.ok)throw Error(r.error||'Could not record payment');
  }
  credit('Cash',b.cash);credit('UPI',b.upi);
  if(b.cash||b.upi){
    var ledger=ss.getSheetByName(monthKeyToTabName_(month));
    recalculateMonthSheet_(ledger,findHeaderRow_(ledger));
  }
  if(b.due){
    var sh=ensureUdhaarSheet_(ss),note='Receipt '+label+' · '+f.cbV55RecWork.slice(0,140);
    var existing=sh.getLastRow()>=6?sh.getRange(6,1,sh.getLastRow()-5,9).getValues().filter(function(r){return r[8]===uid;}):[];
    if(existing.length){
      if(existing.length!==1||String(existing[0][2])!==who||existing[0][3]!==note||v102Paise_(existing[0][4])!==b.due)throw Error('Check existing linked Udhaar');
    }else{
      var row=Math.max(6,sh.getLastRow()+1),dt=Utilities.formatDate(new Date(record.at),'Asia/Kolkata','dd/MM/yyyy hh:mm a');
      v115Capacity_(sh,row);
      sh.getRange(row,1,1,9).setValues([[row-5,dt,who,note,b.due/100,0,'⏳ PENDING','',uid]]);
      formatUdhaarSheetRows_(sh,row);
    }
  }
  if(!previous.length){
    if(!cloud){cloud=ss.insertSheet('Receipt_Cloud_V93');cloud.getRange(1,1,1,2).setValues([['Receipt ID','JSON']]);cloud.hideSheet();}
    var rNext=cloud.getLastRow()+1;v115Capacity_(cloud,rNext);
    cloud.getRange(rNext,1,1,2).setValues([[bill,json]]);
  }
  if(client){
    function add(event){
      event.at=record.at;event.signature=JSON.stringify([bill,event.type,event.kind||'']);
      v113Append_(ss,desk,event);desk.push(event);
    }
    if(!person)add({type:'customer',key:client,id:client,name:who,mobile:f.cbV63Mobile,archived:false,note:''});
    function link(kind,ref){
      var prev=s.links[kind+'|'+ref];if(prev){if(prev.customer!==client)throw Error('Link conflict');return;}
      add({type:'link',id:'D113-'+Utilities.getUuid(),kind:kind,ref:ref,customer:client});
    }
    link('receipt',bill);if(b.due)link('udhaar',uid);
  }
  SpreadsheetApp.flush();cbCacheBustAll_(month);
  record.status='done';ss.getSheetByName(j.name).getRange(old+2,1).setValue(JSON.stringify(record));SpreadsheetApp.flush();
  return result();
}
function v115Summary_(ss,counts118){
  var accounts=v113State_(v113Rows_(ss)),journal=v115Journal_(ss),inventory=v114StockState_(v114BusinessJournal_(ss).rows);
  var work=v113Sources_(ss,'work').filter(function(w){return ['Pending','Under Process','Completed'].includes(w.status);});
  var pending=journal.rows.filter(function(x){return x.status==='pending';}).map(function(x){return {uuid:x.id.slice(5),party:x.party,total:x.total,date:x.date};});
  var products=v114Values_(inventory.products).filter(function(x){return !x.archived&&x.qty<=x.low;});
  var due=Object.create(null);
  var smart=v112Records_(ss),alerts118;
  smart.forEach(function(a){var x=a.data;if(x.type==='due')due[x.udhaarId]=x.date;});
  if(counts118){
    try{alerts118=v118Counts_(v112BankView_(ss,v107Records_(v107Sheet_(false,ss)),smart));}
    catch(inboxError){alerts118=null;}
  }
  return {ok:true,work:work.length,ready:work.filter(function(w){return w.status==='Completed';}).length,low:products.length,
    alerts118:alerts118,products:products.slice(0,8).map(function(x){return x.name;}),due:due,pending:pending,
    gmail:JSON.parse(PropertiesService.getScriptProperties().getProperty('GMAIL_RUN_115_'+cb83Account_.id)||'null'),
    customers:v114Values_(accounts.customers).filter(function(x){return !x.archived;}).map(function(x){return {key:x.key,name:x.name,mobile:x.mobile};})};
}
function v115Service_(p){
  if(!cb83Account_)throw Error('Authentication required');
  var ss=getTargetSpreadsheet_();
  if(p.op==='summary')return v115Summary_(ss,p.counts118===true);
  if(p.op==='search')return v115Search_(ss,p);
  if(!['checkout','resume','check'].includes(p.op))throw Error('Unknown checkout operation');
  var lock=LockService.getScriptLock();lock.waitLock(18000);
  try{
    if(p.op==='resume'||p.op==='check'){
      var a=v115Journal_(ss).rows.find(function(r){return r.id==='J114-'+p.uuid;});
      if(p.op==='check')return {ok:true,status:a?a.status:'missing'};
      if(!a)throw Error('No checkout found. Retry the original request.');
      var b=JSON.parse(a.signature),f=b.fields;
      p={legacy119:p.legacy119,uuid:b.uuid,party:f.cbV55RecCust,mobile:f.cbV63Mobile,address:f.v92Address,txn:f.cbV63Txn,utr:f.cbV63Utr,
        lines:JSON.parse(f.v87Lines),cash:b.cash,upi:b.upi,due:b.due,discount:Math.round(Number(f.cb70Discount)*100),date:b.date,customer:b.customer};
    }
    return v115Checkout_(ss,p,lock);
  }finally{lock.releaseLock();}
}

function v115Search_(ss,p){
  var q=v113Text_(p.q,80).toLowerCase().replace(/[,₹]/g,'').trim(),month=v112Month_(p.month),data=[],count=0;
  if(q.length<2&&!/^\d$/.test(q))throw Error('Enter a name, number or amount.');
  var start=v114Int_(p.offset||0,0,100000),today=v113Today_();
  function push(type,name,sub,date,value,match){
    if([name,sub,date,value==null?'':(value/100).toFixed(2),match].join(' ').toLowerCase().replace(/[,₹]/g,'').indexOf(q)<0)return;
    if(count++>=start&&data.length<50)data.push({type:type,name:String(name).slice(0,220),sub:String(sub).slice(0,180),date:date||'',value:value});
  }
  var people=v113State_(v113Rows_(ss)).customers;
  v114Values_(people).forEach(function(x){push('Customer',x.name,x.mobile+(x.archived?' · Archived':''),'',null);});
  var references=v119Lookup_(ss);
  v113JsonRows_(ss,'Receipt_Cloud_V93').reverse().forEach(function(x){
    var f=x.fields||{},v=Math.round(Number(f.cbV55RecAmt)*100)+Math.round(Number(f.cbV63Fee||0)*100)-Math.round(Number(f.cb70Discount||0)*100);
    push('Receipt',f.cbV55RecCust||'',(references[x.bill]?v119BillLabel_(references[x.bill])+' · ':'')+(f.cbV63Mobile||'')+' · '+(f.cbV55RecWork||'')+' · '+(f.cbV55RecMode||''),Utilities.formatDate(new Date(x.date),'Asia/Kolkata','yyyy-MM-dd'),Number.isSafeInteger(v)?v:null,x.bill+' '+(f.cbV63Utr||''));
  });
  v113Sources_(ss,'work').reverse().forEach(function(w){push('Work',w.name,[w.mobile,w.label,w.status].join(' · '),w.date,w.govFee+w.serviceFee);});
  v113Sources_(ss,'udhaar').reverse().forEach(function(u){push('Udhaar',u.name,u.label+' · '+u.status,u.date,u.remaining);});
  v112LedgerRows_(ss,month).rows.reverse().forEach(function(a){
    var r=a.r;push('Statement',r[2],r[6],normalizeRawDate_(r[1],ss.getSpreadsheetTimeZone()),v102Paise_(r[3])-v102Paise_(r[4]));
  });
  var inventory=v114StockState_(v114BusinessJournal_(ss).rows);
  v114Values_(inventory.products).forEach(function(x){push('Stock',x.name,(x.sku||'')+' · Qty '+x.qty,'',x.value);});
  v114Values_(inventory.suppliers).forEach(function(x){push('Supplier',x.name,(x.mobile||'')+' · Outstanding','',x.due);});
  v107Records_(v107Sheet_(false)).reverse().forEach(function(a){
    var x=a.data;push('Bank',x.bank+' · '+x.direction,x.status+(x.refEnd?' · Ref …'+x.refEnd:''),x.date,x.paise);
  });
  return {ok:true,total:count,items:data};
}

function v115CheckDue_(ss,id){
  var x=v115Journal_(ss).rows.find(function(t){return t.id==='J114-'+id.slice(8);});
  if(!x||x.status!=='done')throw Error('Complete pending checkout before settling.');
}

// Shared by Apps Script and the in-memory tutorial. Input is always masked.
function v116Page_(rows,p,today){
  const f=p.filter||{},view=f.view||'all',banks=Object.create(null),counts={all:0,today:0,pending:0,failed:0,posted:0,matched:0,ignored:0,similar:0};
  const q=String(f.q||'').toLowerCase().trim().slice(0,60),uncertain=new Set(Array.isArray(p.uncertain)?p.uncertain.slice(0,100):[]);
  if(f.from&&f.to&&f.from>f.to)throw Error('Choose the start date before the end date.');
  let credit=0,debit=0,credits=0,debits=0,pending=0,failed=0;
  const matches=rows.filter(x=>{
    if(x.status==='pending'&&uncertain.has(x.id))x.status='failed';
    const current=x.date===today;
    counts.all++;if(current)counts.today++;
    counts[x.status]++;if(x.possibleDuplicate)counts.similar++;
    banks[x.bank]=(banks[x.bank]||0)+1;
    if(view!=='all'&&view!=='history'&&(view==='today'?!current:view==='similar'?!x.possibleDuplicate:x.status!==view))return false;
    if((f.bank&&x.bank!==f.bank)||(f.type&&x.direction!==f.type)||(f.source&&!x.sources.includes(f.source))||(f.status&&f.status!==x.status))return false;
    if((f.from&&x.date<f.from)||(f.to&&x.date>f.to)||(f.min&&x.paise<f.min)||(f.max&&x.paise>f.max))return false;
    if(q&&![x.party,x.bank,x.category,x.date,x.refEnd,x.last4,(x.paise/100).toFixed(2),x.time].join(' ').toLowerCase().includes(q.replace(/[,₹]/g,'').trim()))return false;
    if(x.status==='pending')pending++;
    if(x.status==='failed')failed++;
    if(x.status!=='ignored'){
      if(x.direction==='CREDIT'){credits++;credit+=x.paise;}else{debits++;debit+=x.paise;}
    }
    return true;
  });
  const order=(a,b)=>b.date.localeCompare(a.date)||b.time.localeCompare(a.time)||b.created-a.created||b.id.localeCompare(a.id);
  matches.sort((a,b)=>f.sort==='high'?b.paise-a.paise||order(a,b):f.sort==='old'?order(b,a):order(a,b));
  const total=matches.length,limit=10,offset=Math.min(Math.max(0,Math.floor((Number(p.offset)||0)/limit)*limit),Math.max(0,Math.floor((total-1)/limit)*limit));
  return {ok:true,today,counts,banks,totals:{credit,debit,credits,debits,pending,failed},total,limit,offset,items:matches.slice(offset,offset+limit)};
}

// V116. Bank Alerts uses the signed-in user's existing Bank_Sync_V107 inbox.
function v116Row_(a,candidates){
  const d=a.data,x=v107Public_(a,candidates(a));
  x.status=d.status==='ignored'&&(d.transferId||d.category==='Existing Statement matched (V114)')?'matched':
    d.status==='pending'&&d.postAttemptDate?'failed':d.status;
  x.party=d.party116||'';x.time=d.time116||'';x.revision=d.revision116||0;
  x.attempt=d.status==='pending'&&!!d.postAttemptDate;
  x.category=d.postAttemptCategory||d.category||'';
  if(x.attempt)x.postingDate=d.postAttemptDate;
  x.sources=Array.from(new Set(x.sources.map(s=>s==='gmail'?'email':s==='manual'&&d.channel116?d.channel116:s).concat(d.also116||[])));
  x.viaGmail=d.origins.some(o=>o.type==='gmail');
  return x;
}
function v116Fields_(f){
  if(!f||!['sms','email','manual'].includes(f.channel))throw Error('Choose SMS or email.');
  const time=String(f.time||''),party=String(f.party||'').trim().replace(/ +/g,' ');
  if(time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw Error('Check the time in IST.');
  if(party.length>70||/^[=+\-]|[@<>\[\]\x00-\x1f]|\d{6,}|\b(otp|password|pin|cvv|utr)\b/i.test(party)||party.replace(/\D/g,'').length>6)throw Error('Use a short name without account numbers or private details.');
  const ref=String(f.reference||'').trim().toUpperCase();
  if(ref&&!/\d/.test(ref))throw Error('Enter a valid bank reference or leave blank.');
  const x=v107Normalize_({source:'manual',bank:f.bank,direction:f.direction,paise:f.paise,date:f.date,last4:f.last4,reference:ref,sourceId:'review116'},'manual');
  const sid=v107Hash_(JSON.stringify(['review116',x.bank,x.date,x.direction,x.paise,x.last4,x.refHash,time,party.toUpperCase()]));
  x.origins=[{type:'manual',hash:sid}];x.id='B107-'+sid;
  x.party116=party;x.time116=time;x.channel116=f.channel;
  return x;
}
function v116Save_(p,records,sh,a){
  const x=v116Fields_(p.fields);
  if(a){
    if(a.data.status!=='pending'||a.data.postAttemptDate)throw Error('Only an unposted alert can be edited.');
    if(!x.refHash){x.refHash=a.data.refHash;x.refEnd=a.data.refEnd;}
    if(a.data.refHash&&x.refHash!==a.data.refHash)throw Error('A saved reference is protected. Check History for this payment.');
  }
  const old=records.find(b=>b!==a&&b.data.id===x.id);
  const same=records.filter(b=>b!==a&&x.refHash&&x.refHash===b.data.refHash&&x.bank===b.data.bank&&x.direction===b.data.direction&&(!x.last4||!b.data.last4||b.data.last4===x.last4));
  if(same.length>1||same.some(b=>x.paise!==b.data.paise))throw Error('Conflicting reference. Check History by reference ending before continuing.');
  const existing=old||same[0];
  if(existing){
    if(a)throw Error('This alert already exists. Check History.');
    // A pasted email is not a verified Gmail origin. Keep secondary labels out of automatic eligibility.
    if(same.length===1&&existing.data.status==='pending'&&!existing.data.postAttemptDate&&existing.data.date===x.date&&
       !v116Row_(existing,v110BankCandidates_(records)).sources.includes(x.channel116)){
      existing.data.also116=(existing.data.also116||[]).concat(x.channel116);
      v107Write_(sh,existing);SpreadsheetApp.flush();
    }
    return {ok:true,already:true,item:v116Row_(existing,v110BankCandidates_(records))};
  }
  if(a){
    const d=a.data;
    if(d.refHash&&(d.bank!==x.bank||d.last4!==x.last4||d.direction!==x.direction))throw Error('This reference belongs to another bank, account or direction. Ignore and re-import the corrected alert.');
    Object.assign(d,{party116:x.party116,time116:x.time116,bank:x.bank,date:x.date,last4:x.last4,paise:x.paise,direction:x.direction,
      refHash:x.refHash,refEnd:x.refEnd,dual:false,revision116:(d.revision116||0)+1,updated116:Date.now()});
  }else{
    if(records.length>=20000)throw Error('Bank Sync inbox full.');
    a={row:records.length+2,data:x};records.push(a);
    sh=sh||v107Sheet_(true);
  }
  v107Write_(sh,a);SpreadsheetApp.flush();
  return {ok:true,item:v116Row_(a,v110BankCandidates_(records))};
}
function v116Banking_(p){
  if(!cb83Account_)throw Error('Authentication required');
  const lock=LockService.getScriptLock();lock.waitLock(p.op==='list'?6000:20000);
  try{
    if(p.sessionToken){const user=cb83Session_(p.sessionToken);if(user.id!==cb83Account_.id||user.book!==cb83Account_.book)throw Error('Sign in again');}
    const ss=getTargetSpreadsheet_(),sh=v107Sheet_(false),rows=v112BankView_(ss,v107Records_(sh));
    if(p.op==='list'){
      const all=v110BankCandidates_(rows);
      const page=v116Page_(rows.map(a=>v116Row_(a,all)),p,Utilities.formatDate(new Date(),'Asia/Kolkata','yyyy-MM-dd'));
      const props=PropertiesService.getScriptProperties();
      page.gmail=!!props.getProperty(v107KeyName_(cb83Account_.id));
      if(page.gmail){
        try{const last=JSON.parse(props.getProperty('GMAIL_RUN_115_'+cb83Account_.id)||'null');
          if(last&&Number.isSafeInteger(last.at))page.scan={at:last.at,recognized:last.recognized,added:last.added,unsupported:last.unsupported};}catch(e){}
      }
      return page;
    }
    if(p.op==='import')return v116Save_(p,rows,sh,null);
    const a=rows.find(v=>v.data.id===p.id);
    if(!a)throw Error('Alert missing. Refresh the inbox.');
    const response=()=>({ok:true,item:v116Row_(a,v110BankCandidates_(rows))});
    if(p.op==='get')return response();
    if(p.revision!==(a.data.revision116||0))throw Error('Details changed. Refresh and review this alert again.');
    if(p.op==='edit')return v116Save_(p,rows,sh,a);
    if(!['ignore','post'].includes(p.op)||p.confirmed!==true)throw Error('Explicit confirmation required.');
    if(a.data.status!=='pending')return response();
    const x=a.data;
    const r=v107Review_({id:x.id,revision:p.revision,decision:p.op,date:x.date,category:p.category,confirmDistinct:p.confirmDistinct===true},rows,sh,lock);
    if(!r.ok)return r;
    SpreadsheetApp.flush();return response();
  }finally{lock.releaseLock();}
}

function v111AccountRows_(sh){
  if(!sh)return [];
  if(sh.getRange(1,1).getValue()!=='Account tracking V111')throw Error('Account register sheet name already occupied');
  var last=sh.getLastRow();
  if(last>10001)throw Error('Account register limit reached');
  if(last<2)return [];
  return sh.getRange(2,1,last-1,1).getValues().map(function(r){var x=JSON.parse(r[0]);if(!x||!/^A111-[a-f0-9-]{36}$|^M111-[a-f0-9-]{36}$/i.test(x.id)||!['account','transfer','adjustment'].includes(x.type))throw Error('Account register damaged; restore backup');return x;});
}
function v111Text_(s,n){
  if(typeof s!=='string'||!(s=s.trim())||s.length>n||/^[=+@-]|[\r\n\x00-\x1f]/.test(s))throw Error('Invalid account text');
  return s;
}
function v111Paise_(n,allowNegative){
  if(!Number.isSafeInteger(n)||Math.abs(n)>10000000000||(!allowNegative&&n<=0))throw Error('Invalid amount');
  return n;
}
function v111Snapshot_(rows){
  var accounts=rows.filter(function(x){return x.type==='account';}).map(function(x){return Object.assign({},x,{balance:x.opening});});
  var map=Object.create(null);accounts.forEach(function(a){if(map[a.id])throw Error('Duplicate account id');map[a.id]=a;});
  var moves=rows.filter(function(x){return x.type!=='account';});
  moves.forEach(function(x){
    if(x.type==='transfer'){if(!map[x.from]||!map[x.to]||x.from===x.to)throw Error('Invalid register transfer');map[x.from].balance-=x.paise;map[x.to].balance+=x.paise;}
    else{if(!map[x.account])throw Error('Missing adjustment account');map[x.account].balance+=x.paise;}
  });
  return {ok:true,accounts:accounts,movements:moves.slice(-100).reverse(),movementCount:moves.length};
}
// V118. Fast path only for an ordinary journalled append under saveTransaction_'s lock.
// Keep financial totals in integer paise. Do not trust cached or client running totals.
function v118Append_(sh,header,values,row,month,tz) {
  var credit=0,debit=0,count=0;
  for(var i=0;i<values.length;i++){
    var v=values[i],c=parseMoney_(v[3]),d=parseMoney_(v[4]);
    if(!String(v[2]||'').trim()&&!c&&!d)continue;
    credit+=v102Paise_(c);debit+=v102Paise_(d);count++;
    if(v[0]!==count||v[5]!==(credit-debit)/100)return null;
  }
  credit+=v102Paise_(row[3]);debit+=v102Paise_(row[4]);
  if(![credit,debit,credit-debit].every(Number.isSafeInteger))throw Error("Amount outside supported range.");
  var next=header+values.length+1;
  row[0]=++count;row[5]=(credit-debit)/100;
  v115Capacity_(sh,next);
  sh.getRange(next,1,1,9).setValues([row]);
  if(header===5)sh.getRange("A3:G3").setValues([[credit/100,"",debit/100,"",row[5],"",count]]);
  SpreadsheetApp.flush();
  try {cbCacheRemoveLarge_("cb_dash_v17_"+month);} catch(cacheError){}
  var result={ok:true,rowIndex:next,monthKey:month};
  // A single consistent snapshot avoids a second HTTP round trip on ordinary months.
  if(next<=3005){
    var dash=getDashboardDataUncached_(month,{values:values.concat([row]),header:header,tz:tz});
    if(dash.ok)result.dashboard=dash;
  }
  return result;
}
function v118Date_(val,tz){
  if(val instanceof Date&&!isNaN(val.getTime())){
    if(tz==='Asia/Kolkata'||tz==='Asia/Calcutta'){
      var iso=new Date(val.getTime()+19800000).toISOString(),h=+iso.slice(11,13),m=iso.slice(14,16);
      return [iso.slice(0,10),iso.slice(8,10)+'/'+iso.slice(5,7)+'/'+iso.slice(0,4)+
        (h||+m?' '+('0'+(h%12||12)).slice(-2)+':'+m+(h<12?' AM':' PM'):'')];
    }
  }
  return [normalizeRawDate_(val,tz),formatDisplayDate_(val,tz)];
}
// The account register and incoming alerts are independent. Never count an alert as a posting.
function v118Counts_(inbox){
  const counts={pending:0,failed:0};
  for(const a of inbox)if(a.data.status==='pending')counts[a.data.postAttemptDate?'failed':'pending']++;
  return counts;
}
// The last ten dated movements only. Opening and current balances use all book records.
function v118Mini_(ss,journal,account){
  if(typeof account!=='string'||!/^A111-[a-f0-9-]{36}$/i.test(account))throw Error('Choose a bank account.');
  const history={id:account,rows:[]};
  const result=v112AccountData_(ss,journal,history);
  const a=result.accounts.find(x=>x.kind==='bank'&&x.id===account);
  if(!a)throw Error('Bank account not found.');
  history.rows.sort((a,b)=>b.date.localeCompare(a.date)||b.order-a.order);
  return {ok:true,account:a.id,opening:a.opening,date:a.date,balance:a.combinedTracked,
    count:history.rows.length,items:history.rows.slice(0,10).map(x=>({date:x.date,paise:x.paise,label:x.label,kind:x.kind}))};
}


function v118Bank_(p){
  if(!cb83Account_)throw Error('Sign in again.');
  const ss=getTargetSpreadsheet_(),journal=v112Records_(ss);
  if(p.op==='mini')return v118Mini_(ss,journal,p.account);
  const inbox=v112BankView_(ss,v107Records_(v107Sheet_(false,ss)),journal);
  const today=Utilities.formatDate(new Date(),'Asia/Kolkata','yyyy-MM-dd');
  const all=v110BankCandidates_(inbox), f=p.filter||{};
  const filtered=inbox.map(a=>v116Row_(a,all));
  const page=v116Page_(filtered,{filter:f,offset:p.offset,uncertain:p.uncertain},today);
  if(p.op==='page')return page;
  const book=v112AccountData_(ss,journal);
  page.accounts=book.accounts.filter(a=>a.kind==='bank').map(a=>({
    id:a.id,bank:a.bank,last4:a.last4,name:a.name,opening:a.opening,date:a.date,
    linkedNet:a.linkedNet,linkedCount:a.linkedCount,combinedTracked:a.combinedTracked
  }));
  page.review=book.linkReview.length;
  page.moves=book.transfers.slice(0,5).map(m=>({
    date:m.date,paise:m.paise,from:(book.accounts.find(a=>a.id===m.from)||{}).name||'Account',
    to:(book.accounts.find(a=>a.id===m.to)||{}).name||'Account'
  }));
  return page;
}

function v111Accounts_(p){
  if(!cb83Account_)throw Error('Authentication required');
  var lock=LockService.getScriptLock();lock.waitLock(p.op==='list'?6000:20000);
  try{
    var ss=getTargetSpreadsheet_(),sh=ss.getSheetByName('Accounts_V111'),rows=v111AccountRows_(sh);
    if(p.op==='list')return v111Snapshot_(rows);
    if(!['add','transfer','adjustment'].includes(p.op))throw Error('Unknown accounts action');
    var prefix=p.op==='add'?'A111-':'M111-';
    if(typeof p.id!=='string'||p.id.indexOf(prefix)!==0||!/^[AM]111-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(p.id))throw Error('Invalid movement id');
    var date=v107Date_(p.date),x={id:p.id,type:p.op==='add'?'account':p.op,date:date},
      accounts=rows.filter(function(r){return r.type==='account';});
    function account(id){var a=accounts.find(function(r){return r.id===id;});if(!a||date<a.date)throw Error('Account or start date invalid');return a;}
    if(p.op==='add'){
      x.name=v111Text_(p.name,50);x.kind=p.kind;
      if(!['bank','cash'].includes(x.kind))throw Error('Invalid account type');
      x.bank=x.kind==='bank'?String(p.bank||'').trim().toUpperCase():'';
      x.last4=x.kind==='bank'?String(p.last4||''):'';
      if(x.kind==='bank'&&(!/^[A-Z][A-Z0-9 _-]{0,29}$/.test(x.bank)||!/^\d{4}$/.test(x.last4)))throw Error('Enter bank label and last four digits only');
      x.opening=v111Paise_(p.opening,true);
    }else if(p.op==='transfer'){
      var from=account(p.from),to=account(p.to);
      if(from.id===to.id)throw Error('Choose two different accounts');
      x.from=from.id;x.to=to.id;x.paise=v111Paise_(p.paise,false);x.note=v111Text_(p.note||'Internal transfer',100);
    }else{
      x.account=account(p.account).id;x.paise=v111Paise_(p.paise,true);
      if(!x.paise)throw Error('Adjustment cannot be zero');
      x.note=v111Text_(p.note,100);
    }
    var old=rows.find(function(r){return r.id===x.id;});
    if(old){if(JSON.stringify(old)!==JSON.stringify(x))throw Error('Request id already used for different details');return v111Snapshot_(rows);}
    if(p.op==='add'){
      if(accounts.length>=30)throw Error('Maximum 30 accounts');
      if(accounts.some(function(a){return a.name.toLowerCase()===x.name.toLowerCase()||(a.kind==='bank'&&x.kind==='bank'&&a.bank===x.bank&&a.last4===x.last4);}))throw Error('Account already exists');
    }else if(rows.some(function(r){return r.type===x.type&&r.date===x.date&&r.paise===x.paise&&r.from===x.from&&r.to===x.to&&r.account===x.account&&r.note===x.note;})&&p.confirmDistinct!==true){
      return {ok:false,code:'POSSIBLE_DUPLICATE',error:'Identical movement already recorded. Check history.'};
    }
    if(rows.length>=10000)throw Error('Account register limit reached');
    if(!sh){sh=ss.insertSheet('Accounts_V111');sh.getRange(1,1).setValue('Account tracking V111');sh.hideSheet();}
    sh.getRange(rows.length+2,1).setValue(JSON.stringify(x));SpreadsheetApp.flush();rows.push(x);
    return v111Snapshot_(rows);
  }finally{lock.releaseLock();}
}


// V114: independent, per-account inventory/supplier and reconciliation journals.
// A journal entry never posts to or edits a monthly Cashbook sheet.
function v114Id_(x){if(typeof x!=='string'||!/^J114-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(x))throw Error('Invalid request ID');return x;}
function v114Text_(x,n,optional){return v113Text_(x,n,optional);}
function v114Int_(n,min,max){if(!Number.isSafeInteger(n)||n<min||n>max)throw Error('Invalid quantity or amount');return n;}
function v114Date_(x){var d=v112CalendarDate_(x);if(d>v113Today_())throw Error('Future transaction date not allowed');return d;}
function v114Journal_(ss,name,header){
  var sh=ss.getSheetByName(name);if(!sh)return {sh:null,rows:[],name:name,header:header};
  if(sh.getRange(1,1).getValue()!==header)throw Error('Private journal sheet name occupied');
  var n=sh.getLastRow()-1;if(n>10000)throw Error('Journal limit exceeded');
  var seen=Object.create(null),rows=n>0?sh.getRange(2,1,n,1).getValues().map(function(r){
    var x=JSON.parse(r[0]);if(!x||typeof x.type!=='string'||typeof x.signature!=='string'||seen[v114Id_(x.id)])throw Error('Journal damaged; restore backup');seen[x.id]=true;return x;
  }):[];return {sh:sh,rows:rows,name:name,header:header};
}
function v114Append_(ss,j,x){
  if(j.rows.length>=10000)throw Error('Journal full; export and contact support');
  var raw=JSON.stringify(x);if(raw.length>12000)throw Error('Journal record too large');
  var sh=j.sh;if(!sh){sh=ss.insertSheet(j.name);sh.getRange(1,1).setValue(j.header);sh.hideSheet();}
  var next=j.rows.length+2;if(sh.getMaxRows&&next>sh.getMaxRows())sh.insertRowsAfter(sh.getMaxRows(),Math.max(100,next-sh.getMaxRows()));
  sh.getRange(next,1).setValue(raw);SpreadsheetApp.flush();
}
function v114Signature_(p,keys){return JSON.stringify(keys.map(function(k){return p[k]===undefined?null:p[k];}));}
function v114Repeat_(j,id,op,signature){
  var old=j.rows.find(function(x){return x.id===id;});if(!old)return null;
  if(old.type!==op||old.signature!==signature)throw Error('Request ID conflict');return {ok:true,repeat:true,id:id};
}
function v114BusinessJournal_(ss){return v114Journal_(ss,'Business_V114','Inventory and supplier journal V114');}
function v114ReconJournal_(ss){return v114Journal_(ss,'Bank_Reconcile_V114','Bank reconciliation journal V114');}
function v114ReconcileMap_(ss,j){
  var map=Object.create(null);
  (j||v114ReconJournal_(ss)).rows.forEach(function(x){
    if(x.type==='match')map[x.alert]=x;else if(x.type==='unmatch')delete map[x.alert];else throw Error('Invalid reconciliation journal event');
  });return map;
}
function v114Values_(m){return Object.keys(m).map(function(k){return m[k];});}
function v114StockState_(rows){
  var s={products:Object.create(null),suppliers:Object.create(null),movements:[],voided:Object.create(null)};
  rows.forEach(function(x){if(x.type==='void')s.voided[x.target]=x;});
  rows.forEach(function(x){
    if(x.type==='product'){
      var p=s.products[x.key];
      if(!p)p={key:x.key,qty:0,value:0,lots:[],lastDate:'',opened:false};
      Object.assign(p,{rev:x.id,name:x.name,sku:x.sku,low:x.low,archived:x.archived});s.products[x.key]=p;return;
    }
    if(x.type==='supplier'){
      var u=s.suppliers[x.key]||{key:x.key,due:0,lastDate:'',opened:false};
      Object.assign(u,{rev:x.id,name:x.name,mobile:x.mobile,archived:x.archived});s.suppliers[x.key]=u;return;
    }
    if(x.type==='void'||s.voided[x.id])return;
    var e=Object.assign({},x),p=x.product?s.products[x.product]:null,u=x.supplier?s.suppliers[x.supplier]:null;
    if(['opening','purchase','sale'].includes(x.type)){
      if(!p)throw Error('Product missing in journal');if(x.date<p.lastDate)throw Error('Out-of-order stock movement');
      if(x.type==='sale'){
        if(x.qty>p.qty)throw Error('Insufficient stock in journal');
        var left=x.qty,cost=0;
        while(left){var lot=p.lots[0],take=Math.min(left,lot.qty);cost+=take*lot.unit;lot.qty-=take;left-=take;if(!lot.qty)p.lots.shift();}
        p.qty-=x.qty;p.value-=cost;e.cost=cost;e.total=x.qty*x.unit;e.margin=e.total-cost;
      }else{
        p.lots.push({qty:x.qty,unit:x.unit});p.qty+=x.qty;p.value+=x.qty*x.unit;e.total=x.qty*x.unit;
      }
      p.lastDate=x.date;p.opened=true;
    }
    if(u){
      if(x.date<u.lastDate)throw Error('Out-of-order supplier movement');
      if(x.type==='purchase')u.due+=e.total-x.paid;
      else if(x.type==='payment')u.due-=x.amount;
      else if(x.type==='supplierOpening')u.due+=x.amount;
      if(u.due<0)throw Error('Supplier payment exceeds outstanding');u.lastDate=x.date;u.opened=true;
    }else if(x.type==='payment'||x.type==='supplierOpening'||x.supplier)throw Error('Supplier missing in journal');
    if(!['opening','purchase','sale','payment','supplierOpening'].includes(x.type))throw Error('Invalid business movement');
    s.movements.push(e);
  });return s;
}
function v114BusinessReport_(ss,s,month){
  var r={sales:0,cost:0,gross:0,purchases:0,payments:0,stockValue:0,units:0,supplierDue:0,low:0,products:0,byProduct:[],services:[],serviceUncosted:0,serviceCount:0};
  var by=Object.create(null);
  v114Values_(s.products).forEach(function(p){r.stockValue+=p.value;r.units+=p.qty;if(!p.archived){r.products++;if(p.qty<=p.low)r.low++;}});
  v114Values_(s.suppliers).forEach(function(u){r.supplierDue+=u.due;});
  s.movements.forEach(function(x){
    if(x.date.slice(0,7)!==month)return;
    if(x.type==='purchase')r.purchases+=x.total;
    if(x.type==='payment')r.payments+=x.amount;
    if(x.type==='sale'){
      r.sales+=x.total;r.cost+=x.cost;r.gross+=x.margin;
      var p=by[x.product]||(by[x.product]={name:s.products[x.product].name,qty:0,sales:0,cost:0,gross:0});
      p.qty+=x.qty;p.sales+=x.total;p.cost+=x.cost;p.gross+=x.margin;
    }
  });r.byProduct=v114Values_(by).sort(function(a,b){return b.sales-a.sales;});
  // CSC fee figures are manually recorded, grouped by work date. They are not
  // cashbook profit or additive to stock margin (overlap may exist).
  var desk=v113State_(v113Rows_(ss)),groups=Object.create(null),work=v113Sources_(ss,'work'),refs=Object.create(null);
  work.forEach(function(w){refs[w.ref]=(refs[w.ref]||0)+1;});
  work.forEach(function(w){
    if(w.date.slice(0,7)!==month)return;r.serviceCount++;
    var c=desk.costs[w.ref],link=desk.links['work|'+w.ref];if(!c||!link||refs[w.ref]!==1){r.serviceUncosted++;return;}
    var g=groups[w.label]||(groups[w.label]={name:w.label,count:0,collected:0,government:0,direct:0,margin:0});
    g.count++;g.collected+=c.collected;g.government+=c.govPaid;g.direct+=c.directCost;g.margin+=c.collected-c.govPaid-c.directCost;
  });r.services=v114Values_(groups).sort(function(a,b){return b.collected-a.collected;});return r;
}
function v114Business_(p){
  if(!cb83Account_)throw Error('Authentication required');var lock=LockService.getScriptLock();lock.waitLock(p.op==='view'?6000:15000);
  try{
    if(p.sessionToken){var auth=cb83Session_(p.sessionToken);if(auth.id!==cb83Account_.id||auth.book!==cb83Account_.book)throw Error('Account changed');}
    var ss=getTargetSpreadsheet_(),j=v114BusinessJournal_(ss),s=v114StockState_(j.rows),op=p.op,today=v113Today_();
    if(op==='view'){
      var month=v112Month_(p.month),q=v114Text_(p.q||'',100,true).toLowerCase(),offset=v114Int_(p.offset||0,0,10000);
      var products=v114Values_(s.products).map(function(x){var y=Object.assign({},x);delete y.lots;return y;}).sort(function(a,b){return a.name.localeCompare(b.name);});
      var suppliers=v114Values_(s.suppliers).sort(function(a,b){return a.name.localeCompare(b.name);});
      var report=p.report===true?v114BusinessReport_(ss,s,month):null;
      var last=s.movements.length?s.movements[s.movements.length-1].id:'';
      var movementById=Object.create(null),eventById=Object.create(null);s.movements.forEach(function(x){movementById[x.id]=x;});j.rows.forEach(function(x){eventById[x.id]=x;});
      var history=j.rows.filter(function(x){return ['opening','purchase','sale','payment','supplierOpening','void'].includes(x.type);}).map(function(x){
        var a=movementById[x.id]||x,origin=x.type==='void'?eventById[x.target]:x,product=origin&&origin.product,supplier=origin&&origin.supplier;
        return {id:x.id,type:x.type,date:x.date,product:product?s.products[product].name:'',supplier:supplier?s.suppliers[supplier].name:'',qty:x.qty,unit:x.unit,total:a.total===undefined&&x.qty!==undefined?x.qty*x.unit:a.total,paid:x.paid,amount:x.amount,cost:a.cost,margin:a.margin,note:x.note,voided:!!s.voided[x.id],canVoid:x.id===last,target:x.target,reversedType:x.type==='void'&&origin?origin.type:'',reversedDate:x.type==='void'&&origin?origin.date:''};
      }).filter(function(x){return x.date.slice(0,7)===month&&(!q||[x.product,x.supplier,x.type,x.note].join(' ').toLowerCase().includes(q));}).reverse();
      return {ok:true,today:today,products:products,suppliers:suppliers,history:history.slice(offset,offset+40),total:history.length,offset:offset,report:report,stockValue:products.reduce(function(n,x){return n+x.value;},0),supplierDue:suppliers.reduce(function(n,x){return n+x.due;},0),low:products.filter(function(x){return !x.archived&&x.qty<=x.low;}).length};
    }
    if(!['product','supplier','opening','purchase','sale','payment','supplierOpening','void'].includes(op))throw Error('Unknown business action');
    var id=v114Id_(p.id),signature=v114Signature_(p,['key','rev','name','sku','low','mobile','archived','product','supplier','date','qty','unit','paid','amount','note','target']);
    var repeat=v114Repeat_(j,id,op,signature);if(repeat)return repeat;
    var e={type:op,id:id,signature:signature,at:Date.now()};
    if(op==='product'||op==='supplier'){
      var map=op==='product'?s.products:s.suppliers,old=p.key&&map[p.key];
      if(p.key&&(!old||old.rev!==p.rev))throw Error('Record changed; refresh before saving');
      e.key=old?old.key:id;e.name=v114Text_(p.name,100);e.archived=p.archived===true;
      if(!old&&v114Values_(map).length>=(op==='product'?300:200))throw Error('Register limit reached');
      if(v114Values_(map).some(function(x){return x.key!==e.key&&x.name.toLowerCase()===e.name.toLowerCase();}))throw Error('Name already exists');
      if(op==='product'){e.sku=v114Text_(p.sku||'',40,true);e.low=v114Int_(p.low,0,1000000);if(e.sku&&v114Values_(map).some(function(x){return x.key!==e.key&&x.sku.toLowerCase()===e.sku.toLowerCase();}))throw Error('SKU already exists');if(e.archived&&old&&old.qty)throw Error('Clear stock before archiving');}
      else{e.mobile=v114Text_(p.mobile||'',10,true);if(e.mobile&&!/^\d{10}$/.test(e.mobile))throw Error('Enter 10-digit mobile');if(e.archived&&old&&old.due)throw Error('Clear outstanding before archiving');}
    }else if(op==='void'){
      var latest=s.movements[s.movements.length-1];if(!latest||latest.id!==p.target)throw Error('Only the latest active movement can be reversed. Refresh history.');
      e.target=latest.id;e.date=today;e.note=v114Text_(p.note,250);
      // Reversing a purchase after archiving a product/supplier is blocked to
      // prevent an archived record from unexpectedly carrying a balance.
      var projected=v114StockState_(j.rows.concat(e));
      if(v114Values_(projected.products).some(function(x){return x.archived&&x.qty;})||v114Values_(projected.suppliers).some(function(x){return x.archived&&x.due;}))throw Error('Reactivate affected record before reversing');
    }else{
      e.date=v114Date_(p.date);e.note=v114Text_(p.note||'',250,true);
      if(['opening','purchase','sale'].includes(op)){
        var product=s.products[p.product];if(!product||product.archived)throw Error('Choose an active product');e.product=product.key;
        if(e.date<product.lastDate)throw Error('Date precedes last stock movement');
        if(op==='opening'&&product.opened)throw Error('Opening stock allowed before first movement only');
        e.qty=v114Int_(p.qty,1,1000000);e.unit=v114Int_(p.unit,0,100000000);var total=v114Int_(e.qty*e.unit,0,10000000000);
        if(op==='sale'&&e.qty>product.qty)throw Error('Insufficient stock');
        if(op!=='sale'&&product.qty+e.qty>1000000)throw Error('Stock quantity limit');
        if(op==='purchase'){
          e.paid=v114Int_(p.paid,0,total);e.supplier=p.supplier||'';
          if(e.paid<total&&!e.supplier)throw Error('Select supplier for unpaid purchase');
        }
      }
      if(op==='payment'||op==='supplierOpening'){e.supplier=p.supplier;e.amount=v114Int_(p.amount,1,10000000000);}
      if(e.supplier){
        var supplier=s.suppliers[e.supplier];if(!supplier||supplier.archived)throw Error('Choose an active supplier');
        if(e.date<supplier.lastDate)throw Error('Date precedes last supplier movement');
        if(op==='supplierOpening'&&supplier.opened)throw Error('Opening payable allowed before first movement only');
        if(op==='payment'&&e.amount>supplier.due)throw Error('Payment exceeds supplier outstanding');
      }
      if(s.movements.some(function(x){return x.type===e.type&&x.date===e.date&&x.product===e.product&&x.supplier===e.supplier&&x.qty===e.qty&&x.unit===e.unit&&x.paid===e.paid&&x.amount===e.amount&&x.note===e.note;})&&p.confirmDistinct!==true)return {ok:false,code:'POSSIBLE_DUPLICATE',error:'Identical movement already exists. Review history first.'};
      v114StockState_(j.rows.concat(e));
    }
    v114Append_(ss,j,e);return {ok:true,id:id};
  }finally{lock.releaseLock();}
}
function v114LedgerCandidates_(ss,x,cache){
  var month=x.date.slice(0,7),book=cache[month]||(cache[month]=v112LedgerRows_(ss,month));
  var counts=Object.create(null);book.rows.forEach(function(a){counts[a.key]=(counts[a.key]||0)+1;});
  return book.rows.filter(function(a){
    var r=a.r,raw=r[1],dt='';
    if(Object.prototype.toString.call(raw)==='[object Date]'&&!isNaN(+raw))dt=Utilities.formatDate(raw,ss.getSpreadsheetTimeZone()||'Asia/Kolkata','yyyy-MM-dd');
    else{var str=String(raw||'').trim(),iso=str.match(/^(20\d{2}-\d{2}-\d{2})(?:$|[T ])/),dmy=str.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](20\d{2})(?:$| )/);if(iso)dt=iso[1];else if(dmy)dt=dmy[3]+'-'+dmy[2].padStart(2,'0')+'-'+dmy[1].padStart(2,'0');}
    try{v112CalendarDate_(dt);}catch(err){return false;}
    // Do not use opening balances, settlements, cash, or auto-posted bank entries.
    if(counts[a.key]!==1||(v112SystemRow_(r)&&!/^CB80-C115-U-/.test(r[8]))||/opening balance|\[Cash\]\s*$/i.test(String(r[2]||''))||dt!==x.date)return false;
    var credit=v102Paise_(r[3]),debit=v102Paise_(r[4]);
    return x.direction==='CREDIT'?credit===x.paise&&debit===0:debit===x.paise&&credit===0;
  }).map(function(a){return {month:month,key:a.key,date:x.date,description:String(a.r[2]||'').slice(0,300),category:String(a.r[6]||''),paise:x.paise};});
}
function v114Reconcile_(p){
  if(!cb83Account_)throw Error('Authentication required');var lock=LockService.getScriptLock();lock.waitLock(p.op==='list'||p.op==='candidates'?6000:15000);
  try{
    if(p.sessionToken){var auth=cb83Session_(p.sessionToken);if(auth.id!==cb83Account_.id||auth.book!==cb83Account_.book)throw Error('Account changed');}
    var ss=getTargetSpreadsheet_(),j=v114ReconJournal_(ss),map=v114ReconcileMap_(ss,j),op=p.op,raw=v107Records_(v107Sheet_(false)),transfers=v112MatchedAlertMap_(v112Records_(ss)),cache=Object.create(null);
    var used=Object.create(null);v114Values_(map).forEach(function(x){used[x.month+'|'+x.key]=x.alert;});
    var bank=raw.find(function(a){return a.data.id===p.alert;}),x=bank&&bank.data;
    if(op==='list'){
      var month=v112Month_(p.month),bankFilter=v114Text_(p.bank||'',30,true).toUpperCase(),offset=v114Int_(p.offset||0,0,20000);
      var status=p.status||'all';if(!['all','pending','matched','posted','ignored'].includes(status))throw Error('Invalid filter');
      var list=raw.filter(function(a){return a.data.date.slice(0,7)===month&&(!bankFilter||a.data.bank===bankFilter);}).map(function(a){
        var d=a.data,m=map[d.id],st=d.status==='pending'?(m?'matched':transfers[d.id]?'ignored':'pending'):d.status;
        return {id:d.id,bank:d.bank,date:d.date,direction:d.direction,paise:d.paise,last4:d.last4,refEnd:d.refEnd,status:st,attempt:!!d.postAttemptDate,matched:!!m};
      }).filter(function(a){return status==='all'||a.status===status;}).sort(function(a,b){return b.date.localeCompare(a.date)||a.id.localeCompare(b.id);});
      return {ok:true,items:list.slice(offset,offset+40),total:list.length,offset:offset,banks:Array.from(new Set(raw.map(function(a){return a.data.bank;}))).sort()};
    }
    if(!x)throw Error('Bank alert not found');var m=map[x.id];
    if(op==='candidates'){
      if(m){
        var found=v114LedgerCandidates_(ss,x,cache).find(function(a){return a.key===m.key&&a.month===m.month;});
        return {ok:true,matched:true,revision:m.id,stale:!found,items:found?[found]:[]};
      }
      if(x.status!=='pending'||x.postAttemptDate||transfers[x.id])throw Error('Alert already handled or posting awaiting confirmation');
      var candidates=v114LedgerCandidates_(ss,x,cache).filter(function(a){return !used[a.month+'|'+a.key];});
      return {ok:true,matched:false,items:candidates.slice(0,100),total:candidates.length};
    }
    if(!['match','unmatch'].includes(op))throw Error('Unknown reconciliation action');
    var id=v114Id_(p.id),sig=v114Signature_(p,['alert','month','key','rev','note']),repeat=v114Repeat_(j,id,op,sig);if(repeat)return repeat;
    var e={id:id,type:op,signature:sig,at:Date.now(),alert:x.id};
    if(op==='match'){
      if(m||x.status!=='pending'||x.postAttemptDate||transfers[x.id])throw Error('Alert already handled or posting awaiting confirmation');
      if((x.revision116||0)!==(p.bankRevision||0))throw Error('Alert changed. Refresh and match again.');
      if(p.confirmed!==true)throw Error('Confirm the selected bank transaction');
      var key=typeof p.key==='string'&&p.key.length<=3000?p.key:'',month=v112Month_(p.month);
      if(used[month+'|'+key])throw Error('Statement entry already matched');
      if(!v114LedgerCandidates_(ss,x,cache).some(function(a){return a.key===key&&a.month===month;}))throw Error('Entry changed, missing or not an exact candidate');
      e.month=month;e.key=key;
    }else{
      if(!m||p.rev!==m.id)throw Error('Match changed; refresh');
      if(x.status!=='pending'||transfers[x.id])throw Error('Alert status changed; review Bank Sync');
      e.note=v114Text_(p.note,250);
    }
    v114Append_(ss,j,e);return {ok:true,id:id};
  }finally{lock.releaseLock();}
}

// V114 Android device sign-in. Only a hash is stored for each device.
// The login secret is separate from (and outlives) an ordinary logout.
function cb114FpKey_(id) { return 'CB114_FINGERPRINT_' + id; }
function cb114Devices_(props, id) {
  var list = JSON.parse(props.getProperty(cb114FpKey_(id)) || '[]');
  if (!list.length) return [];
  var now=Date.now(), epoch=v113Epoch_(id);
  return list.filter(function(d){return d.until > now && d.epoch === epoch;});
}
function cb114ManagePhone_(p) {
  if (!cb83Account_ || !p || p.action !== 'v114Phone') throw Error('Authentication required');
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var a = cb83Session_(p.sessionToken);
    if (a.id !== cb83Account_.id || a.id !== p.owner || a.book !== cb83Account_.book) throw Error('Account changed');
    if (p.op === 'status') return {ok:true, deviceLogin:1};
    if (typeof p.slot !== 'string' || !/^[a-f0-9]{32}$/.test(p.slot)) throw Error('Invalid device ID');
    var props = PropertiesService.getScriptProperties();
    var devices = cb114Devices_(props, a.id);
    if (p.op === 'enable') {
      if (typeof p.hash !== 'string' || !/^[a-f0-9]{64}$/.test(p.hash)) throw Error('Invalid device registration');
      if (devices.some(function(d){return d.slot === p.slot;})) throw Error('Device already registered');
      if (devices.length >= 5) throw Error('Device limit reached. Revoke other sessions in Security, then enable again.');
      devices.push({slot:p.slot, hash:p.hash, book:a.book, email:a.email, epoch:a.v113Epoch || '', until:Date.now()+30*86400000});
    } else if (p.op === 'disable') {
      devices = devices.filter(function(d){return d.slot !== p.slot;});
    } else throw Error('Invalid device action');
    if (devices.length) props.setProperty(cb114FpKey_(a.id), JSON.stringify(devices));
    else props.deleteProperty(cb114FpKey_(a.id));
    return {ok:true, deviceLogin:1, slot:p.slot};
  } finally {lock.releaseLock();}
}

function cb114PhoneLogin_(p) {
  var denied = {ok:false, code:'RELINK'};
  if (!p || p.action !== 'v114PhoneLogin' || typeof p.owner !== 'string' || !/^USR-[A-Z0-9]{1,48}$/.test(p.owner) ||
      typeof p.slot !== 'string' || !/^[a-f0-9]{32}$/.test(p.slot) ||
      typeof p.proof !== 'string' || !/^[a-f0-9]{64}$/.test(p.proof)) return denied;
  var id = p.owner, props = PropertiesService.getScriptProperties();
  var hash = v107Hash_('cb114.'+p.slot+'.'+p.proof);
  function valid() {
    var ds = cb114Devices_(props,id);
    for (var i=0;i<ds.length;i++) {
      var d = ds[i];
      if (d.slot !== p.slot || typeof d.hash !== 'string' || d.hash.length !== hash.length) continue;
      var diff=0;
      for (var j=0;j<hash.length;j++) diff |= hash.charCodeAt(j) ^ d.hash.charCodeAt(j);
      if (diff === 0 && !v93Blocked_(id) && d.book && props.getProperty('CB83_BOOK_'+id) === d.book) return d;
    }
    return null;
  }
  // Reject invalid credentials before any spreadsheet access. Recheck under
  // the same lock as device removal, blocking and session revocation.
  if (!valid()) return denied;
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var device=valid();
    if (!device) return denied;
    var sh=getUsersSheet_(SpreadsheetApp.openById(SPREADSHEET_ID));
    var row=findUserRowByEmail_(sh,device.email);
    if (row<2) return denied;
    var user=sanitizeUserRecord_(sh.getRange(row,1,1,9).getValues()[0]);
    if (user.userId !== id || user.email.trim().toLowerCase() !== device.email || !valid()) return denied;
    var token=Utilities.getUuid()+Utilities.getUuid();
    CacheService.getScriptCache().put('CB83_SESSION_'+token,JSON.stringify({
      id:id,email:device.email,book:device.book,v113Epoch:device.epoch
    }),21600);
    user.sessionToken=token;
    return {ok:true,user:user};
  } finally {lock.releaseLock();}
}


