require('dotenv').config();
const pool=require('./pool');
const {calculateTotals}=require('../utils/money');
const names=['Aarav Sharma','Isha Patel','Vivaan Desai','Anaya Kulkarni','Arjun Mehta','Saanvi Joshi','Reyansh Shah','Aadhya Nair','Advait Rao','Myra Iyer','Kabir Singh','Diya Verma','Atharv Gupta','Kiara Reddy','Ishaan Jain','Sara Khan','Rudra Pawar','Pari Malhotra','Omkar Patil','Riya Chavan','Neil Thomas','Tara Menon','Yash More','Mira Sethi','Devika Naidu'];
const cities=['Pune','Mumbai','Nashik','Bengaluru','Hyderabad','Delhi','Nagpur','Chennai','Latur','Kolhapur'];
const products=[['Laptop',40000],['Monitor',10000],['Keyboard',1200],['Mouse',650],['Headphones',1800],['Webcam',2500],['Printer',8500],['SSD',4200]];
(async()=>{
 const conn=await pool.getConnection();
 try{
  await conn.beginTransaction();
  await conn.query('SET FOREIGN_KEY_CHECKS=0');
  await conn.query('DELETE FROM payments');await conn.query('DELETE FROM order_items');await conn.query('DELETE FROM orders');await conn.query('DELETE FROM customers');
  await conn.query('ALTER TABLE customers AUTO_INCREMENT=1');await conn.query('ALTER TABLE orders AUTO_INCREMENT=1');
  await conn.query('SET FOREIGN_KEY_CHECKS=1');
  const ids=[];
  for(let i=0;i<25;i++){
   const [r]=await conn.query('INSERT INTO customers(customer_code,full_name,email,mobile,city,status) VALUES(?,?,?,?,?,?)',
    [`CUS-${String(i+1).padStart(4,'0')}`,names[i],`customer${i+1}@example.com`,`900000${String(i+1).padStart(4,'0')}`,cities[i%cities.length],i%7===0?'Inactive':'Active']);
   ids.push(r.insertId);
  }
  for(let i=0;i<50;i++){
   const chosen=[products[i%products.length],products[(i+2)%products.length]];
   const items=chosen.map((p,j)=>({product_name:p[0],quantity:1+(i+j)%3,unit_price:p[1]}));
   const totals=calculateTotals(items,i%4===0?10:0,18);
   const date=new Date(Date.UTC(2026,(i%12),1+(i*3)%27)).toISOString().slice(0,10);
   const [o]=await conn.query(`INSERT INTO orders(order_ref,customer_id,order_date,subtotal,discount_percent,discount_amount,gst_percent,gst_amount,grand_total)
    VALUES(?,?,?,?,?,?,?,?,?)`,[`ORD-SEED-${String(i+1).padStart(4,'0')}`,ids[i%25],date,totals.subtotal,totals.discount_percent,totals.discount_amount,18,totals.gst_amount,totals.grand_total]);
   for(const it of totals.items) await conn.query('INSERT INTO order_items(order_id,product_name,quantity,unit_price,line_total) VALUES(?,?,?,?,?)',[o.insertId,it.product_name,it.quantity,it.unit_price,it.line_total]);
   if(i%3!==0){
    const amount=Math.round(Number(totals.grand_total)*(i%2===0?0.5:1)*100)/100;
    await conn.query('INSERT INTO payments(order_id,transaction_ref,idempotency_key,payment_date,amount) VALUES(?,?,?,?,?)',
     [o.insertId,`PAY-SEED-${i+1}`,`SEED-KEY-${i+1}`,date,amount]);
   }
  }
  await conn.commit();console.log('Seed complete: 25 customers and 50 orders.');
 }catch(e){await conn.rollback();console.error(e);process.exitCode=1;}finally{conn.release();await pool.end();}
})();
