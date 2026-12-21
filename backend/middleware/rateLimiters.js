const {rateLimit}=require('express-rate-limit');
const { ipKeyGenerator } = require('express-rate-limit');

//1)Function to create rate limiter
const make=(windowMs,max,message,extra={})=>
rateLimit({
    windowMs,max,standardHeaders:true,legacyHeaders:false,message:{message},...extra
});

const byUser = (req) => (req.user && req.user.id) ? req.user.id : ipKeyGenerator(req.ip);  
exports.globalLimiter=make(15*60*1000,300,'Too many requests from this IP, please try again later');

exports.authLimiter=make(15*60*1000,4,'Too many login attempts from this IP, please try again later',
    {skipSuccessfulRequests:true} ); //dont count successful logins
exports.userLimiter=make(15*60*1000,200,'Too many requests from this user, please try again later',{keyGenerator:byUser});  //per user
exports.postLimiter = make(10 * 60 * 1000, 5, 'You are posting too fast, slow down.', { keyGenerator: byUser });
exports.commentLimiter = make(5 * 60 * 1000, 20, 'You are commenting too fast, slow down.', { keyGenerator: byUser });
exports.voteLimiter = make(60 * 1000, 60, 'You are voting too fast, slow down.', { keyGenerator: byUser });
exports.aiLimiter = make(60 * 60 * 1000, 10, 'AI summary limit reached, try again later.', { keyGenerator: byUser, skipFailedRequests: true });//exports makes limiters available for other files