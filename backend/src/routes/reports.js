const router=require('express').Router();
const pool=require('../db/pool');
router.get('/summary',async(req,res,next)=>{
 try{
  const [[customers]]=await pool.query('SELECT COUNT(*) total_customers FROM customers');
  const [[orders]]=await pool.query('SELECT COUNT(*) total_orders,COALESCE(SUM(grand_total),0) total_sales FROM orders');
  const [[payments]]=await pool.query('SELECT COALESCE(SUM(amount),0) payments_received FROM payments');
  res.json({...customers,...orders,...payments,total_outstanding:Number(orders.total_sales)-Number(payments.payments_received)});
 }catch(e){next(e);}
});
router.get('/outstanding',async(req,res,next)=>{
 try{
  const from=req.query.from||'1000-01-01',to=req.query.to||'9999-12-31';
  const [rows]=await pool.query(`SELECT c.id,c.customer_code,c.full_name,c.email,c.city,
    COUNT(o.id) order_count,COALESCE(SUM(o.grand_total),0) order_total,
    COALESCE(SUM(COALESCE(p.paid,0)),0) paid_total,
    COALESCE(SUM(o.grand_total-COALESCE(p.paid,0)),0) outstanding
    FROM customers c JOIN orders o ON o.customer_id=c.id
    LEFT JOIN (SELECT order_id,SUM(amount) paid FROM payments GROUP BY order_id) p ON p.order_id=o.id
    WHERE o.order_date BETWEEN ? AND ? GROUP BY c.id ORDER BY outstanding DESC`,[from,to]);
  res.json(rows);
 }catch(e){next(e);}
});
router.get('/monthly',async(req,res,next)=>{
 try{
  const from=req.query.from||'1000-01-01',to=req.query.to||'9999-12-31';
  const [rows]=await pool.query(`SELECT month_key, SUM(sales) sales, SUM(collections) collections FROM (
    SELECT DATE_FORMAT(order_date,'%Y-%m') month_key,grand_total sales,0 collections FROM orders WHERE order_date BETWEEN ? AND ?
    UNION ALL
    SELECT DATE_FORMAT(payment_date,'%Y-%m') month_key,0 sales,amount collections FROM payments WHERE payment_date BETWEEN ? AND ?
  ) x GROUP BY month_key ORDER BY month_key`,[from,to,from,to]);
  res.json(rows);
 }catch(e){next(e);}
});
router.get('/outstanding.csv',async(req,res,next)=>{
 try{
  const from=req.query.from||'1000-01-01',to=req.query.to||'9999-12-31';
  const [rows]=await pool.query(`SELECT c.customer_code,c.full_name,c.email,c.city,COUNT(o.id) order_count,
    COALESCE(SUM(o.grand_total),0) order_total,COALESCE(SUM(COALESCE(p.paid,0)),0) paid_total,
    COALESCE(SUM(o.grand_total-COALESCE(p.paid,0)),0) outstanding
    FROM customers c JOIN orders o ON o.customer_id=c.id
    LEFT JOIN (SELECT order_id,SUM(amount) paid FROM payments GROUP BY order_id) p ON p.order_id=o.id
    WHERE o.order_date BETWEEN ? AND ? GROUP BY c.id ORDER BY outstanding DESC`,[from,to]);
  const headers=['Customer Code','Name','Email','City','Orders','Order Total','Paid Total','Outstanding'];
  const esc=v=>`"${String(v??'').replace(/"/g,'""')}"`;
  const csv=[headers,...rows.map(r=>[r.customer_code,r.full_name,r.email,r.city,r.order_count,r.order_total,r.paid_total,r.outstanding])].map(row=>row.map(esc).join(',')).join('\n');
  res.setHeader('Content-Type','text/csv');res.setHeader('Content-Disposition','attachment; filename="customer-outstanding-report.csv"');res.send(csv);
 }catch(e){next(e);}
});
module.exports=router;
