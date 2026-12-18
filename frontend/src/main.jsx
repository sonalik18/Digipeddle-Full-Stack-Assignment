import React,{useEffect,useState} from 'react';import{createRoot}from'react-dom/client';
import{BarChart,Bar,XAxis,YAxis,Tooltip,CartesianGrid,ResponsiveContainer,Legend}from'recharts';
import{api}from'./api';import'./style.css';
function App(){
 const [tab,setTab]=useState('Customers'),[customers,setCustomers]=useState([]),[orders,setOrders]=useState([]),[error,setError]=useState(''),[loading,setLoading]=useState(false);
 const [search,setSearch]=useState(''),[status,setStatus]=useState(''),[page,setPage]=useState(1),[pagination,setPagination]=useState({});
 const [customerModal,setCustomerModal]=useState(null),[orderModal,setOrderModal]=useState(null),[detail,setDetail]=useState(null),[summary,setSummary]=useState({}),[outstanding,setOutstanding]=useState([]),[monthly,setMonthly]=useState([]),[from,setFrom]=useState('2026-01-01'),[to,setTo]=useState('2026-12-31');
 const loadCustomers=async()=>{setLoading(true);try{const q=`?page=${page}&limit=8&search=${encodeURIComponent(search)}&status=${status}`;const d=await api.customers(q);setCustomers(d.data);setPagination(d.pagination);setError('');}catch(e){setError(e.message)}finally{setLoading(false)}};
 const loadOrders=async()=>{setLoading(true);try{setOrders(await api.orders());setError('')}catch(e){setError(e.message)}finally{setLoading(false)}};
 const loadReports=async()=>{setLoading(true);try{const [s,o,m]=await Promise.all([api.summary(),api.outstanding(from,to),api.monthly(from,to)]);setSummary(s);setOutstanding(o);setMonthly(m);setError('')}catch(e){setError(e.message)}finally{setLoading(false)}};
 useEffect(()=>{if(tab==='Customers')loadCustomers();if(tab==='Orders')loadOrders();if(tab==='Reports')loadReports()},[tab,page,search,status,from,to]);
 const money=n=>`₹${Number(n||0).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})}`;
 const refresh=()=>{if(tab==='Customers')loadCustomers();if(tab==='Orders')loadOrders();if(tab==='Reports')loadReports()};
 const nav=['Customers','Orders','Reports'];
 return <div className="app"><aside><div className="brand"><span>dp</span><div>DIGIPEDDLE<small>TECHNOLOGIES</small></div></div><p className="muted">WORKSPACE</p>{nav.map(n=><button className={tab===n?'nav active':'nav'} onClick={()=>setTab(n)} key={n}>{n==='Customers'?'♙':n==='Orders'?'▤':'▥'}　{n}</button>)}<div className="sidefoot">Customer Order & Payment<br/>Management</div></aside>
 <main><header><div><div className="eyebrow">FULL STACK ASSIGNMENT</div><h1>{tab} {tab==='Customers'?'Management':tab==='Orders'?'& Payments':'& Analytics'}</h1></div><div className="user">SK <span>Sonali Kulkarni</span></div></header>
 {error&&<div className="alert">{error}<button onClick={()=>setError('')}>×</button></div>}
 {tab==='Customers'&&<section className="panel"><div className="toolbar"><div><h2>Customer Directory</h2><p>Manage customer profiles and account status.</p></div><button className="primary" onClick={()=>setCustomerModal({})}>＋ Add Customer</button></div><div className="filters"><input placeholder="Search name, email or mobile..." value={search} onChange={e=>{setPage(1);setSearch(e.target.value)}}/><select value={status} onChange={e=>setStatus(e.target.value)}><option value="">All statuses</option><option>Active</option><option>Inactive</option></select></div>{loading?<p className="empty">Loading customers...</p>:customers.length===0?<p className="empty">No customers found.</p>:<div className="tablewrap"><table><thead><tr><th>Customer</th><th>Email / Mobile</th><th>City</th><th>Status</th><th>Created</th><th>Actions</th></tr></thead><tbody>{customers.map(c=><tr key={c.id}><td><b>{c.full_name}</b><small>{c.customer_code}</small></td><td>{c.email}<small>{c.mobile}</small></td><td>{c.city}</td><td><span className={`pill ${c.status.toLowerCase()}`}>{c.status}</span></td><td>{String(c.created_at).slice(0,10)}</td><td><button className="link" onClick={()=>setCustomerModal(c)}>Edit</button><button className="link danger" onClick={async()=>{if(confirm('Delete this customer?')){try{await api.deleteCustomer(c.id);loadCustomers()}catch(e){setError(e.message)}}}}>Delete</button></td></tr>)}</tbody></table></div>}<div className="pagination"><span>{pagination.total||0} customers</span><div><button disabled={page<=1} onClick={()=>setPage(page-1)}>Previous</button><b>Page {page} of {Math.max(1,pagination.totalPages||1)}</b><button disabled={page>=(pagination.totalPages||1)} onClick={()=>setPage(page+1)}>Next</button></div></div></section>}
 {tab==='Orders'&&<section className="panel"><div className="toolbar"><div><h2>Orders & Payments</h2><p>Create orders, record collections and track balances.</p></div><button className="primary" onClick={()=>setOrderModal({})}>＋ Create Order</button></div>{loading?<p className="empty">Loading orders...</p>:orders.length===0?<p className="empty">No orders found.</p>:<div className="tablewrap"><table><thead><tr><th>Order Ref</th><th>Customer</th><th>Date</th><th>Grand Total</th><th>Paid</th><th>Outstanding</th><th>Status</th><th>Actions</th></tr></thead><tbody>{orders.map(o=><tr key={o.id}><td><b>{o.order_ref}</b></td><td>{o.customer_name}</td><td>{String(o.order_date).slice(0,10)}</td><td>{money(o.grand_total)}</td><td>{money(o.paid_amount)}</td><td>{money(o.outstanding_amount)}</td><td><span className={`pill ${o.payment_status==='Paid'?'active':o.payment_status==='Unpaid'?'inactive':'partial'}`}>{o.payment_status}</span></td><td><button className="link" onClick={async()=>setDetail(await api.order(o.id))}>View / Pay</button><button className="link danger" onClick={async()=>{if(confirm('Delete this order?')){try{await api.deleteOrder(o.id);loadOrders()}catch(e){setError(e.message)}}}}>Delete</button></td></tr>)}</tbody></table></div>}</section>}
 {tab==='Reports'&&<><div className="metrics">{[['Total Customers',summary.total_customers],['Total Orders',summary.total_orders],['Total Sales',money(summary.total_sales)],['Payments Received',money(summary.payments_received)],['Outstanding',money(summary.total_outstanding)]].map(([a,b])=><div className="metric" key={a}><span>{a}</span><strong>{b??'—'}</strong></div>)}</div><section className="panel"><div className="toolbar"><div><h2>Sales vs Collections</h2><p>Monthly sales are based on order date; collections on payment date.</p></div><div className="datefilters"><input type="date" value={from} onChange={e=>setFrom(e.target.value)}/><input type="date" value={to} onChange={e=>setTo(e.target.value)}/></div></div><div className="chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={monthly}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="month_key"/><YAxis/><Tooltip formatter={v=>money(v)}/><Legend/><Bar dataKey="sales" name="Sales" fill="#1c7180"/><Bar dataKey="collections" name="Collections" fill="#efaa58"/></BarChart></ResponsiveContainer></div></section><section className="panel"><div className="toolbar"><div><h2>Customer-wise Outstanding</h2><p>Current balances for orders placed within selected order-date range.</p></div><button className="secondary" onClick={async()=>{try{const blob=await api.csv(from,to);const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='customer-outstanding-report.csv';a.click();URL.revokeObjectURL(url)}catch(e){setError(e.message)}}}>↓ Export CSV</button></div><div className="tablewrap"><table><thead><tr><th>Customer</th><th>City</th><th>Orders</th><th>Order Total</th><th>Paid</th><th>Outstanding</th></tr></thead><tbody>{outstanding.map(r=><tr key={r.id}><td><b>{r.full_name}</b><small>{r.customer_code}</small></td><td>{r.city}</td><td>{r.order_count}</td><td>{money(r.order_total)}</td><td>{money(r.paid_total)}</td><td>{money(r.outstanding)}</td></tr>)}</tbody></table>{!outstanding.length&&<p className="empty">No report data for this date range.</p>}</div></section></>}
 </main>
 {customerModal&&<CustomerModal item={customerModal} close={()=>setCustomerModal(null)} save={async d=>{await api.saveCustomer(d,customerModal.id);setCustomerModal(null);loadCustomers()}}/>}
 {orderModal&&<OrderModal item={orderModal} close={()=>setOrderModal(null)} save={async d=>{await api.saveOrder(d,orderModal.id);setOrderModal(null);loadOrders()}} setError={setError}/>}
 {detail&&<OrderDetail item={detail} close={()=>setDetail(null)} edit={()=>{setOrderModal(detail);setDetail(null)}} pay={async amount=>{await api.payment(detail.id,amount);setDetail(await api.order(detail.id));loadOrders()}} setError={setError}/>}
 </div>
}
// function CustomerModal({item,close,save}){const [form,setForm]=useState({full_name:item.full_name||'',email:item.email||'',mobile:item.mobile||'',city:item.city||'',status:item.status||'Active'}),[busy,setBusy]=useState(false),[err,setErr]=useState('');const change=e=>setForm({...form,[e.target.name]:e.target.value});return <div className="overlay"><form className="modal" onSubmit={async e=>{e.preventDefault();setBusy(true);try{await save(form)}catch(x){setErr(x.message)}finally{setBusy(false)}}}><button type="button" className="x" onClick={close}>×</button><h2>{item.id?'Edit Customer':'Add Customer'}</h2>{err&&<div className="alert">{err}</div>}{[['full_name','Full name'],['email','Email'],['mobile','Mobile number'],['city','City']].map(([n,l])=><label key={n}>{l}<input name={n} value={form[n]} onChange={change} required/></label>)}<label>Status<select name="status" value={form.status} onChange={change}><option>Active</option><option>Inactive</option></select></label><button className="primary" disabled={busy}>{busy?'Saving...':'Save Customer'}</button></form></div>}

function CustomerModal({ item, close, save }) {
  const [form, setForm] = useState({
    full_name: item.full_name || '',
    email: item.email || '',
    mobile: item.mobile || '',
    city: item.city || '',
    status: item.status || 'Active'
  });

  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const change = (e) => {
    const { name, value } = e.target;

    if (name === 'mobile') {
      if (!/^\d{0,10}$/.test(value)) return;
    }

    setForm({ ...form, [name]: value });
    setErr('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(form.email.trim())) {
      setErr('Please enter a valid email address.');
      return;
    }

    if (!/^\d{10}$/.test(form.mobile)) {
      setErr('Mobile number must contain exactly 10 digits.');
      return;
    }

    setBusy(true);

    try {
      await save({
        ...form,
        email: form.email.trim()
      });
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="overlay">
      <form className="modal" onSubmit={handleSubmit}>
        <button type="button" className="x" onClick={close}>×</button>

        <h2>{item.id ? 'Edit Customer' : 'Add Customer'}</h2>

        {err && <div className="alert">{err}</div>}

        <label>
          Full name
          <input
            name="full_name"
            value={form.full_name}
            onChange={change}
            required
          />
        </label>

        <label>
          Email
          <input
            type="email"
            name="email"
            value={form.email}
            onChange={change}
            required
          />
        </label>

        <label>
          Mobile number
          <input
            type="tel"
            name="mobile"
            value={form.mobile}
            onChange={change}
            maxLength={10}
            inputMode="numeric"
            required
          />
        </label>

        <label>
          City
          <input
            name="city"
            value={form.city}
            onChange={change}
            required
          />
        </label>

        <label>
          Status
          <select
            name="status"
            value={form.status}
            onChange={change}
          >
            <option>Active</option>
            <option>Inactive</option>
          </select>
        </label>

        <button className="primary" disabled={busy}>
          {busy ? 'Saving...' : 'Save Customer'}
        </button>
      </form>
    </div>
  );
}

function OrderModal({close,save,setError,item}){const [customers,setCustomers]=useState([]),[customer,setCustomer]=useState(item?.customer_id?String(item.customer_id):''),[discount,setDiscount]=useState(item?.discount_percent||0),[items,setItems]=useState(item?.items?.map(x=>({product_name:x.product_name,quantity:x.quantity,unit_price:x.unit_price}))||[{product_name:'',quantity:1,unit_price:0}]),[busy,setBusy]=useState(false),[err,setErr]=useState('');useEffect(()=>{api.customers('?page=1&limit=100').then(d=>setCustomers(d.data)).catch(e=>setErr(e.message))},[]);const update=(i,k,v)=>setItems(items.map((x,j)=>i===j?{...x,[k]:v}:x));const total=items.reduce((s,x)=>s+(Number(x.quantity)||0)*(Number(x.unit_price)||0),0),grand=(total-total*Number(discount)/100)*1.18;return <div className="overlay"><form className="modal wide" onSubmit={async e=>{e.preventDefault();setBusy(true);try{await save({customer_id:Number(customer),items:items.map(x=>({...x,quantity:Number(x.quantity),unit_price:Number(x.unit_price)})),discount_percent:Number(discount),gst_percent:item?.gst_percent||18})}catch(x){setErr(x.message)}finally{setBusy(false)}}}><button type="button" className="x" onClick={close}>×</button><h2>{item?.id?'Edit Order':'Create Order'}</h2>{err&&<div className="alert">{err}</div>}<label>Customer<select value={customer} onChange={e=>setCustomer(e.target.value)} required><option value="">Select customer</option>{customers.map(c=><option value={c.id} key={c.id}>{c.full_name} — {c.customer_code}</option>)}</select></label><h3>Line items</h3>{items.map((x,i)=><div className="itemrow" key={i}><input placeholder="Product name" value={x.product_name} onChange={e=>update(i,'product_name',e.target.value)} required/><input type="number" min="1" placeholder="Qty" value={x.quantity} onChange={e=>update(i,'quantity',e.target.value)} required/><input type="number" min="0" step=".01" placeholder="Unit price" value={x.unit_price} onChange={e=>update(i,'unit_price',e.target.value)} required/>{items.length>1&&<button type="button" className="link danger" onClick={()=>setItems(items.filter((_,j)=>i!==j))}>Remove</button>}</div>)}<button type="button" className="secondary" onClick={()=>setItems([...items,{product_name:'',quantity:1,unit_price:0}])}>＋ Add item</button><label>Discount (%)<input type="number" min="0" max="100" value={discount} onChange={e=>setDiscount(e.target.value)}/></label><div className="totalpreview">Estimated total (18% GST): <b>₹{grand.toFixed(2)}</b></div><button className="primary" disabled={busy}>{busy?(item?.id?'Updating...':'Creating...'):(item?.id?'Update Order':'Create Order')}</button></form></div>}
function OrderDetail({item,close,pay,setError,edit}){const [amount,setAmount]=useState(item.outstanding_amount),[busy,setBusy]=useState(false);return <div className="overlay"><div className="modal wide"><button className="x" onClick={close}>×</button><h2>{item.order_ref}</h2><p>{item.customer_name} · {String(item.order_date).slice(0,10)}</p><div className="metrics compact"><div className="metric"><span>Grand Total</span><strong>₹{Number(item.grand_total).toFixed(2)}</strong></div><div className="metric"><span>Paid</span><strong>₹{Number(item.paid_amount).toFixed(2)}</strong></div><div className="metric"><span>Outstanding</span><strong>₹{Number(item.outstanding_amount).toFixed(2)}</strong></div></div><button className="secondary" onClick={edit}>Edit Order</button><h3>Items</h3><ul>{item.items.map(x=><li key={x.id}>{x.product_name} × {x.quantity} — ₹{Number(x.line_total).toFixed(2)}</li>)}</ul><h3>Payment history</h3>{item.payments.length?<ul>{item.payments.map(p=><li key={p.id}>{p.transaction_ref} · {p.payment_date} · ₹{Number(p.amount).toFixed(2)}</li>)}</ul>:<p className="muted">No payments recorded.</p>}{Number(item.outstanding_amount)>0&&<form onSubmit={async e=>{e.preventDefault();setBusy(true);try{await pay(Number(amount))}catch(x){setError(x.message)}finally{setBusy(false)}}}><label>Record payment (max ₹{Number(item.outstanding_amount).toFixed(2)})<input type="number" min=".01" max={item.outstanding_amount} step=".01" value={amount} onChange={e=>setAmount(e.target.value)} required/></label><button className="primary" disabled={busy}>{busy?'Recording...':'Record Payment'}</button></form>}</div></div>}
createRoot(document.getElementById('root')).render(<App/>);

