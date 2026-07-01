const reportModel = require('../models/reportModel');

async function salesReport(req, res) {
  const data = await reportModel.getSalesReport({ startDate: req.query.startDate, endDate: req.query.endDate });
  return res.json({ data });
}

async function stockReport(req, res) {
  const data = await reportModel.getStockReport();
  return res.json({ data });
}

async function lowExpiryReport(req, res) {
  const data = await reportModel.getLowExpiryReport();
  return res.json({ data });
}

async function topSellingReport(req, res) {
  const data = await reportModel.getTopSellingMedicines({ startDate: req.query.startDate, endDate: req.query.endDate });
  return res.json({ data });
}

module.exports = { salesReport, stockReport, lowExpiryReport, topSellingReport };
