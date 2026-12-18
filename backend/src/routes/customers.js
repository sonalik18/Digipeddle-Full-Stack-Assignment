const router = require('express').Router();
const pool = require('../db/pool');
const { AppError } = require('../utils/errors');

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '10', 10)));
    const search = String(req.query.search || '').trim();
    const status = String(req.query.status || '').trim();
    const where = [], params = [];
    if (search) { where.push('(full_name LIKE ? OR email LIKE ? OR mobile LIKE ?)'); params.push(`%${search}%`,`%${search}%`,`%${search}%`); }
    if (['Active','Inactive'].includes(status)) { where.push('status = ?'); params.push(status); }
    const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [[{total}]] = await pool.query(`SELECT COUNT(*) total FROM customers ${clause}`, params);
    const [rows] = await pool.query(`SELECT id, customer_code, full_name, email, mobile, city, status, created_at FROM customers ${clause} ORDER BY id DESC LIMIT ? OFFSET ?`, [...params, limit, (page-1)*limit]);
    res.json({ data: rows, pagination: { page, limit, total, totalPages: Math.ceil(total/limit) } });
  } catch (e) { next(e); }
});
router.post('/', async (req, res, next) => {
  try {
    const { full_name, email, mobile, city, status='Active' } = req.body;
    if (![full_name,email,mobile,city].every(v => typeof v === 'string' && v.trim())) throw new AppError('Name, email, mobile and city are required.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AppError('Enter a valid email address.');
    if (!/^[0-9+() -]{7,20}$/.test(mobile)) throw new AppError('Enter a valid mobile number.');
    if (!['Active','Inactive'].includes(status)) throw new AppError('Invalid customer status.');
    const code = `CUS-${Date.now()}-${Math.floor(Math.random()*1000)}`;
    const [result] = await pool.query('INSERT INTO customers (customer_code,full_name,email,mobile,city,status) VALUES (?,?,?,?,?,?)',
      [code,full_name.trim(),email.trim().toLowerCase(),mobile.trim(),city.trim(),status]);
    const [rows] = await pool.query('SELECT * FROM customers WHERE id=?',[result.insertId]);
    res.status(201).json(rows[0]);
  } catch(e) { next(e); }
});
router.get('/:id', async (req,res,next) => {
  try { const [rows]=await pool.query('SELECT * FROM customers WHERE id=?',[req.params.id]); if(!rows.length) throw new AppError('Customer not found.',404); res.json(rows[0]); }
  catch(e){next(e);}
});
router.put('/:id', async (req,res,next) => {
  try {
    const {full_name,email,mobile,city,status}=req.body;
    if (![full_name,email,mobile,city].every(v=>typeof v==='string'&&v.trim())) throw new AppError('Name, email, mobile and city are required.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AppError('Enter a valid email address.');
    if (!/^[0-9+() -]{7,20}$/.test(mobile)) throw new AppError('Enter a valid mobile number.');
    if (!['Active','Inactive'].includes(status)) throw new AppError('Invalid customer status.');
    const [r]=await pool.query('UPDATE customers SET full_name=?,email=?,mobile=?,city=?,status=? WHERE id=?',
      [full_name.trim(),email.trim().toLowerCase(),mobile.trim(),city.trim(),status,req.params.id]);
    if(!r.affectedRows) throw new AppError('Customer not found.',404);
    const [rows]=await pool.query('SELECT * FROM customers WHERE id=?',[req.params.id]); res.json(rows[0]);
  } catch(e){next(e);}
});
router.delete('/:id', async (req,res,next) => {
  try {
    const [[{count}]]=await pool.query('SELECT COUNT(*) count FROM orders WHERE customer_id=?',[req.params.id]);
    if(Number(count)>0) throw new AppError('This customer has orders and cannot be deleted.');
    const [r]=await pool.query('DELETE FROM customers WHERE id=?',[req.params.id]);
    if(!r.affectedRows) throw new AppError('Customer not found.',404);
    res.json({message:'Customer deleted.'});
  } catch(e){next(e);}
});
module.exports=router;
