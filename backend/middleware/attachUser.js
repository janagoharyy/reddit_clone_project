//Verifying existing JWT token 
const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
    const header = req.headers.authorization; //gets the token from request header
    if (header && header.startsWith('Bearer ')) {
        try {
            const decoded = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET); //verify token
            req.user = { id: decoded.id }; // must match the field your login puts in the token
        } catch (err) {
            // invalid token: leave req.user unset, requireAuth will return 401
        }
    }
    next();
};