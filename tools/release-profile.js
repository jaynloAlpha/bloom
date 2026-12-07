// Project-specific upload profile, confirmed by tool configuration and the
// user's successful release-directory upload on 2026-10-23. Recheck on changes
// to the AppID or WeChat quota; these are not universal platform guarantees.
const MiB=1048576;
module.exports={
  appid:'wxe01bd4b64cca0161',
  verifiedAt:'2026-10-27',
  // Server rejected source size 30761 KB against 30 MB on 2026-10-27.
  // Loose files omit the IDE's archive/metadata overhead. Keep 2 MiB reserve;
  // 28 MiB is also below a decimal 30 MB ceiling. Do not spend the reserve.
  limits:{main:4*MiB,eachPackage:4*MiB,total:28*MiB},
  observedUpload:{sourceKiB:30761,serverLimitLabel:'30MB',reserveBytes:2*MiB},
  maxSubpackages:100,
};
