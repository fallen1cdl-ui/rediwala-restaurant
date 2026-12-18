import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getFirestore, collection, addDoc, getDocs, query, orderBy, onSnapshot, doc, updateDoc, deleteDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyBjHUDURTCxV_Hjbg98wINVCoSyMDtYZw4",
  authDomain: "profound-photon-496611-a0.firebaseapp.com",
  projectId: "profound-photon-496611-a0",
  storageBucket: "profound-photon-496611-a0.firebasestorage.app",
  messagingSenderId: "923386793808",
  appId: "1:923386793808:web:41e5bc8ed44b5509f4e655",
  measurementId: "G-6YD8YNXY6L"
};
const app=initializeApp(firebaseConfig), db=getFirestore(app), auth=getAuth(app);
const $=id=>document.getElementById(id), money=n=>"₹"+Number(n||0).toLocaleString("en-IN");
const isAdminPage=location.pathname.endsWith("admin.html");

if(!isAdminPage){
 let menu=[], cart={};
 const renderCart=()=>{const entries=Object.entries(cart).filter(([,q])=>q>0);$("cart-items").innerHTML=entries.length?entries.map(([id,q])=>{const x=menu.find(m=>m.id===id);return `<p>${escapeHtml(x?.name||"Item")} × ${q} <button data-minus="${id}" class="secondary">−</button> <button data-plus="${id}">+</button></p>`}).join(""):"Your cart is empty.";const total=entries.reduce((s,[id,q])=>s+(menu.find(m=>m.id===id)?.price||0)*q,0);$("total").textContent=money(total);};
 const renderMenu=()=>{$("menu").innerHTML=menu.length?menu.map(x=>`<article class="item"><h3>${escapeHtml(x.name)}</h3><div>${escapeHtml(x.category||"")}</div><div class="price">${money(x.price)}</div><button data-add="${x.id}">Add to cart</button></article>`).join(""):"No menu items yet. Please ask the restaurant to add items."};
 onSnapshot(collection(db,"menu"),snap=>{menu=snap.docs.map(d=>({id:d.id,...d.data()})).filter(x=>x.active!==false);renderMenu();renderCart();},e=>{$("menu").textContent="Could not load menu. Check Firestore setup and rules.";console.error(e)});
 $("menu").addEventListener("click",e=>{const id=e.target.dataset.add;if(id){cart[id]=(cart[id]||0)+1;renderCart()}});
 $("cart-items").addEventListener("click",e=>{const id=e.target.dataset.plus||e.target.dataset.minus;if(!id)return;cart[id]=Math.max(0,(cart[id]||0)+(e.target.dataset.plus?1:-1));renderCart()});
 $("placeOrder").onclick=async()=>{const name=$("customerName").value.trim(),phone=$("phone").value.trim(),entries=Object.entries(cart).filter(([,q])=>q>0);if(!name||!/^\d{10}$/.test(phone)||!entries.length){$("message").textContent="Enter your name, valid 10-digit phone and add at least one item.";return}const lines=entries.map(([id,q])=>{const x=menu.find(m=>m.id===id);return {itemId:id,name:x.name,price:x.price,quantity:q}});const total=lines.reduce((s,x)=>s+x.price*x.quantity,0);$("placeOrder").disabled=true;try{const ref=await addDoc(collection(db,"orders"),{customerName:name,phone,notes:$("notes").value.trim(),items:lines,total,paymentMethod:"Pay at counter",paymentStatus:"Pending",status:"New",createdAt:serverTimestamp()});cart={};renderCart();$("message").textContent=`Order placed! Your order number is ${ref.id.slice(-6).toUpperCase()}. Please pay at the counter.`}catch(e){console.error(e);$("message").textContent="Order could not be placed. Please try again or contact the restaurant."}finally{$("placeOrder").disabled=false}};
}else{
 $("login").onclick=async()=>{try{await signInWithEmailAndPassword(auth,$("email").value.trim(),$("password").value);$("loginMessage").textContent=""}catch(e){$("loginMessage").textContent="Sign-in failed. Check email/password and Firebase Authentication setup."}};
 $("logout").onclick=()=>signOut(auth);
 onAuthStateChanged(auth,user=>{ $("loginPanel").hidden=!!user; $("dashboard").hidden=!user; if(user) startAdmin(); });
 function startAdmin(){
  onSnapshot(collection(db,"menu"),snap=>{const items=snap.docs.map(d=>({id:d.id,...d.data()}));$("adminMenu").innerHTML=items.map(x=>`<div class="order">${escapeHtml(x.name)} · ${money(x.price)} <button class="secondary" data-del="${x.id}">Delete</button></div>`).join("")||"No menu items yet."},console.error);
  onSnapshot(query(collection(db,"orders"),orderBy("createdAt","desc")),snap=>{$("orders").innerHTML=snap.docs.map(d=>{const x=d.data();return `<article class="order"><b>${escapeHtml(x.customerName||"Customer")}</b> · ${escapeHtml(x.phone||"")}<p>${(x.items||[]).map(i=>`${escapeHtml(i.name)} × ${i.quantity}`).join(", ")}</p><p><b>${money(x.total)}</b> · ${escapeHtml(x.paymentMethod||"")} · ${escapeHtml(x.paymentStatus||"")}</p><label>Status <select data-status="${d.id}">${["New","Accepted","Preparing","Ready","Completed","Rejected"].map(s=>`<option ${x.status===s?"selected":""}>${s}</option>`).join("")}</select></label><small>Order ID: ${d.id}</small></article>`}).join("")||"No orders yet."},console.error);
  $("addItem").onclick=async()=>{const name=$("itemName").value.trim(),price=Number($("itemPrice").value),category=$("itemCategory").value.trim();if(!name||!Number.isFinite(price)||price<=0){$("adminMessage").textContent="Enter an item name and valid price.";return}try{await addDoc(collection(db,"menu"),{name,price,category,active:true,createdAt:serverTimestamp()});$("itemName").value="";$("itemPrice").value="";$("itemCategory").value="";$("adminMessage").textContent="Menu item added."}catch(e){$("adminMessage").textContent="Could not add item. Check Firestore rules."}};
  $("adminMenu").onclick=async e=>{const id=e.target.dataset.del;if(id&&confirm("Delete this menu item?"))await deleteDoc(doc(db,"menu",id))};
  $("orders").onchange=async e=>{const id=e.target.dataset.status;if(id)await updateDoc(doc(db,"orders",id),{status:e.target.value,updatedAt:serverTimestamp()})};
 }
}
function escapeHtml(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
