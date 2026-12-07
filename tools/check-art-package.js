const report=require('./package-audit').auditPackage(process.argv[2]||'dist/release',require('./release-profile').limits);
if(report.packages.length>require('./release-profile').maxSubpackages){report.errors.push('Too many subpackages for release profile');report.passed=false;}
console.log(JSON.stringify(report));
if(!report.passed)process.exitCode=1;
