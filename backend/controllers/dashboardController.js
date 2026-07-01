const dashboardModel = require('../models/dashboardModel');

async function dashboard(req, res) {
  const data = await dashboardModel.getDashboardData();
  return res.json({ data });
}

module.exports = { dashboard };
