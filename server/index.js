import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';

const app = express();
const PORT = 3001;

app.use(cors());
app.use(bodyParser.json({ limit: '50mb' })); // Allow large payloads for Excel data

// Temporary in-memory storage
let payments = [];

// Get all payments
app.get('/api/payments', (req, res) => {
  res.json(payments);
});

// Add new payments (bulk or single)
app.post('/api/payments', (req, res) => {
  const newPayments = req.body;
  if (Array.isArray(newPayments)) {
    // Basic validation or sanitization could go here
    const paymentsWithId = newPayments.map(p => ({
      ...p,
      id: p.id || Math.random().toString(36).substr(2, 9),
      estado: p.estado || 'Pendiente' // Default state
    }));
    payments = [...payments, ...paymentsWithId];
  } else {
    payments.push({
      ...newPayments,
      id: newPayments.id || Math.random().toString(36).substr(2, 9),
      estado: newPayments.estado || 'Pendiente'
    });
  }
  res.status(201).json({ message: 'Pagos agregados exitosamente', count: payments.length });
});

// Clear payments (optional utility)
app.delete('/api/payments', (req, res) => {
  payments = [];
  res.json({ message: 'Base de datos temporal limpiada' });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
