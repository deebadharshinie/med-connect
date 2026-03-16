const { pool } = require('../db/config');

const auditLogger = async (req, res, next) => {
  // Store original end function
  const originalEnd = res.end;

  res.end = async function(...args) {
    // Only log data access (GET, POST, PUT, DELETE on API routes)
    if (req.path.startsWith('/api/') && req.method !== 'GET') {
      try {
        const userId = req.user ? req.user.id : null;
        const ipAddress = req.ip || req.connection.remoteAddress;
        const userAgent = req.get('user-agent');
        
        // Determine resource type and ID from path
        const pathParts = req.path.split('/').filter(Boolean);
        const resourceType = pathParts[2] || 'unknown'; // /api/v1/[resource]
        const resourceId = req.params.id || null;

        await pool.query(
          `INSERT INTO audit_logs (user_id, action, resource_type, resource_id, ip_address, user_agent, details)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            userId,
            `${req.method} ${req.path}`,
            resourceType,
            resourceId,
            ipAddress,
            userAgent,
            JSON.stringify({
              body: req.method !== 'GET' ? req.body : undefined,
              query: req.query,
              status: res.statusCode
            })
          ]
        );
      } catch (error) {
        console.error('Audit logging error:', error);
      }
    }

    originalEnd.apply(res, args);
  };

  next();
};

module.exports = { auditLogger };
