const router = require('express').Router();
const pool = require('../db/pool');
const { AppError } = require('../utils/errors');
const { calculateTotals } = require('../utils/money');

async function getOrder(id) {
  const [rows]=await pool.query(`SELECT o.*, c.full_name customer_name,
    COALESCE((SELECT SUM(p.amount) FROM payments p WHERE p.order_id=o.id),0) paid_amount
    FROM orders o JOIN customers c ON c.id=o.customer_id WHERE o.id=?`,[id]);
  if(!rows.length) throw new AppError('Order not found.',404);
  const order=rows[0];
  const [items]=await pool.query('SELECT * FROM order_items WHERE order_id=?',[id]);
  const [payments]=await pool.query('SELECT id,transaction_ref,payment_date,amount FROM payments WHERE order_id=? ORDER BY id DESC',[id]);
  order.items=items; order.payments=payments;
  order.paid_amount=Number(order.paid_amount);
  order.outstanding_amount=Math.max(0,Number(order.grand_total)-order.paid_amount);
  order.payment_status=order.paid_amount<=0?'Unpaid':order.outstanding_amount<=0?'Paid':'Partially Paid';
  return order;
}
router.get('/', async(req,res,next)=>{
  try {
    const [rows]=await pool.query(`SELECT o.id,o.order_ref,o.order_date,o.grand_total,c.full_name customer_name,
      COALESCE(SUM(p.amount),0) paid_amount
      FROM orders o JOIN customers c ON c.id=o.customer_id LEFT JOIN payments p ON p.order_id=o.id
      GROUP BY o.id ORDER BY o.id DESC`);
    res.json(rows.map(o=>({...o, outstanding_amount:Math.max(0,Number(o.grand_total)-Number(o.paid_amount)),
      payment_status:Number(o.paid_amount)<=0?'Unpaid':Number(o.paid_amount)>=Number(o.grand_total)?'Paid':'Partially Paid'})));
  }catch(e){next(e);}
});
router.post('/',async(req,res,next)=>{
  const conn=await pool.getConnection();
  try{
    const {customer_id,order_date,items,discount_percent=0,gst_percent=18}=req.body;
    if(!customer_id) throw new AppError('Select a customer.');
    const totals=calculateTotals(items,discount_percent,gst_percent);
    await conn.beginTransaction();
    const [customers]=await conn.query('SELECT id FROM customers WHERE id=? FOR UPDATE',[customer_id]);
    if(!customers.length) throw new AppError('Selected customer does not exist.');
    const ref=`ORD-${Date.now()}-${Math.floor(Math.random()*1000)}`;
    const [r]=await conn.query(`INSERT INTO orders(order_ref,customer_id,order_date,subtotal,discount_percent,discount_amount,gst_percent,gst_amount,grand_total)
      VALUES(?,?,?,?,?,?,?,?,?)`,[ref,customer_id,order_date||new Date().toISOString().slice(0,10),totals.subtotal,totals.discount_percent,totals.discount_amount,totals.gst_percent,totals.gst_amount,totals.grand_total]);
    for(const item of totals.items) await conn.query('INSERT INTO order_items(order_id,product_name,quantity,unit_price,line_total) VALUES(?,?,?,?,?)',
      [r.insertId,item.product_name,item.quantity,item.unit_price,item.line_total]);
    await conn.commit(); res.status(201).json(await getOrder(r.insertId));
  }catch(e){await conn.rollback().catch(()=>{});next(e);}finally{conn.release();}
});
router.get('/:id',async(req,res,next)=>{try{res.json(await getOrder(req.params.id));}catch(e){next(e);}});
router.put('/:id',async(req,res,next)=>{
  const conn=await pool.getConnection();
  try{
    const {customer_id,order_date,items,discount_percent=0,gst_percent=18}=req.body;
    const totals=calculateTotals(items,discount_percent,gst_percent);
    await conn.beginTransaction();
    const [orders]=await conn.query('SELECT * FROM orders WHERE id=? FOR UPDATE',[req.params.id]);
    if(!orders.length) throw new AppError('Order not found.',404);
    const [[{paid}]]=await conn.query('SELECT COALESCE(SUM(amount),0) paid FROM payments WHERE order_id=?',[req.params.id]);
    if(totals.grand_total < Number(paid)) throw new AppError('Order total cannot be less than the amount already paid.');
    if(customer_id){const [c]=await conn.query('SELECT id FROM customers WHERE id=?',[customer_id]);if(!c.length)throw new AppError('Customer not found.');}
    await conn.query(`UPDATE orders SET customer_id=COALESCE(?,customer_id),order_date=COALESCE(?,order_date),subtotal=?,discount_percent=?,discount_amount=?,gst_percent=?,gst_amount=?,grand_total=? WHERE id=?`,
      [customer_id||null,order_date||null,totals.subtotal,totals.discount_percent,totals.discount_amount,totals.gst_percent,totals.gst_amount,totals.grand_total,req.params.id]);
    await conn.query('DELETE FROM order_items WHERE order_id=?',[req.params.id]);
    for(const item of totals.items) await conn.query('INSERT INTO order_items(order_id,product_name,quantity,unit_price,line_total) VALUES(?,?,?,?,?)',
      [req.params.id,item.product_name,item.quantity,item.unit_price,item.line_total]);
    await conn.commit();res.json(await getOrder(req.params.id));
  }catch(e){await conn.rollback().catch(()=>{});next(e);}finally{conn.release();}
});
router.delete('/:id',async(req,res,next)=>{
  const conn=await pool.getConnection();
  try{
    await conn.beginTransaction();
    const [o]=await conn.query('SELECT id FROM orders WHERE id=? FOR UPDATE',[req.params.id]);
    if(!o.length) throw new AppError('Order not found.',404);
    const [[{count}]]=await conn.query('SELECT COUNT(*) count FROM payments WHERE order_id=?',[req.params.id]);
    if(Number(count)>0) throw new AppError('Orders with recorded payments cannot be deleted.');
    await conn.query('DELETE FROM orders WHERE id=?',[req.params.id]);
    await conn.commit();res.json({message:'Order deleted.'});
  }catch(e){await conn.rollback().catch(()=>{});next(e);}finally{conn.release();}
});
router.get('/:id/payments',async(req,res,next)=>{
  try{const [rows]=await pool.query('SELECT * FROM payments WHERE order_id=? ORDER BY id DESC',[req.params.id]);res.json(rows);}catch(e){next(e);}
});
router.post('/:id/payments',async(req,res,next)=>{
  const conn=await pool.getConnection();
  try{
    const amount=Number(req.body.amount), payment_date=req.body.payment_date||new Date().toISOString().slice(0,10);
    const key=String(req.get('Idempotency-Key')||req.body.idempotency_key||'').trim();
    if(!Number.isFinite(amount)||amount<=0) throw new AppError('Payment amount must be positive.');
    if(!key) throw new AppError('Idempotency-Key header is required.');
    await conn.beginTransaction();
    const [existing]=await conn.query('SELECT * FROM payments WHERE idempotency_key=?',[key]);
    if(existing.length){await conn.commit();return res.json({message:'Duplicate request ignored; original payment returned.',payment:existing[0]});}
    const [orders]=await conn.query('SELECT * FROM orders WHERE id=? FOR UPDATE',[req.params.id]);
    if(!orders.length) throw new AppError('Order not found.',404);
    const [[{paid}]]=await conn.query('SELECT COALESCE(SUM(amount),0) paid FROM payments WHERE order_id=?',[req.params.id]);
    const outstanding=Number(orders[0].grand_total)-Number(paid);
    if(amount>outstanding+0.0001) throw new AppError(`Overpayment rejected. Outstanding amount is ${outstanding.toFixed(2)}.`);
    const ref=`PAY-${Date.now()}-${Math.floor(Math.random()*10000)}`;
    const [r]=await conn.query('INSERT INTO payments(order_id,transaction_ref,idempotency_key,payment_date,amount) VALUES(?,?,?,?,?)',
      [req.params.id,ref,key,payment_date,Math.round(amount*100)/100]);
    await conn.commit();
    const [p]=await pool.query('SELECT * FROM payments WHERE id=?',[r.insertId]);
    res.status(201).json({payment:p[0],order:await getOrder(req.params.id)});
  }catch(e){await conn.rollback().catch(()=>{});next(e);}finally{conn.release();}
});
module.exports=router;
