// Only a successful human release completes this local, one-time lesson.
// Automatic fire and rejected/cancelled/merely queued gestures do not count.
function complete(game){if(game.profile.slingGuideDone)return;game.profile.slingGuideDone=true;game.saveProfile(game.profile);}
module.exports={complete};
