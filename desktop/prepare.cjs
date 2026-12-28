const path=require('node:path');
require('../scripts/bundle.cjs')(path.join(__dirname,'dist'),'windows');
