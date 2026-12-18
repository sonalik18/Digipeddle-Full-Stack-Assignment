const API=import.meta.env.VITE_API_URL||'http://localhost:5000/api';
async function request(path,options={}){
 const res=await fetch(`${API}${path}`,{...options,headers:{'Content-Type':'application/json',...(options.headers||{})}});
 if(!res.ok){const data=await res.json().catch(()=>({message:'Request failed'}));throw new Error(data.message||'Request failed');}
 if(options.download)return res.blob();
 return res.json();
}
export const api={
 customers:(q='')=>request(`/customers${q}`),customer:id=>request(`/customers/${id}`),
 saveCustomer:(data,id)=>request(id?`/customers/${id}`:'/customers',{method:id?'PUT':'POST',body:JSON.stringify(data)}),
 deleteCustomer:id=>request(`/customers/${id}`,{method:'DELETE'}),
 orders:()=>request('/orders'),order:id=>request(`/orders/${id}`),
 saveOrder:(data,id)=>request(id?`/orders/${id}`:'/orders',{method:id?'PUT':'POST',body:JSON.stringify(data)}),
 deleteOrder:id=>request(`/orders/${id}`,{method:'DELETE'}),
 payment:(id,amount)=>request(`/orders/${id}/payments`,{method:'POST',headers:{'Idempotency-Key':crypto.randomUUID()},body:JSON.stringify({amount})}),
 summary:()=>request('/reports/summary'),outstanding:(from,to)=>request(`/reports/outstanding?from=${from}&to=${to}`),
 monthly:(from,to)=>request(`/reports/monthly?from=${from}&to=${to}`),
 csv:(from,to)=>request(`/reports/outstanding.csv?from=${from}&to=${to}`,{download:true})
};
