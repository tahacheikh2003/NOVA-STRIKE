const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'../..');
let playwright;try{playwright=require(process.env.PLAYWRIGHT_MODULE||'playwright');}catch{try{playwright=require('playwright-core');}catch{throw Error('Install Playwright separately or set PLAYWRIGHT_MODULE to its absolute module path.');}}
const chromium={launch:options=>playwright.chromium.launch({...options,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})})};
module.exports={chromium,root};
