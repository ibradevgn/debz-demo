import {esc} from "./ui.js";
export const french = fr=>fr;
export function steps(labels,current) {
  if(current<0)return "";
  return '<ol class="entrySteps">'+labels.map((label,i)=>`<li ${i===current?'aria-current="step"':""} class="${i<=current?"reached":""}">${esc(label)}</li>`).join("")+'</ol>';
}
export function clockState(sent,now=Date.now()){
  const age=Math.max(0,now-sent);
  return {left:Math.max(0,120-Math.floor(age/1000)),wait:Math.max(0,30-Math.floor(age/1000))};
}
export function codeClock(root,sent,attempts,busy,t=french){
  const resend=root.querySelector('[data-action="resend"]');
  if(!resend) return;
  const {left,wait}=clockState(sent);
  const input=root.querySelector('.entryOtp input');
  const status=root.querySelector(".codeClock");
  input.disabled=!left || attempts>=5;
  const hint=root.querySelector(".entryHint");
  if(hint)hint.hidden=input.disabled;
  const full=input.value.length===6;
  root.querySelector('.verifyManual').hidden=busy || input.disabled || !full;
  status.textContent=attempts>=5?t("Trop d’essais. Demandez un nouveau code.","Too many attempts. Request a new code."):
    !left?t("Code expiré. Demandez un nouveau code.","Code expired. Request a new code."):
    t("Code valable encore ","Code valid for ")+[Math.floor(left/60),left%60].map(n=>String(n).padStart(2,"0")).join(":");
  resend.disabled=busy || wait>0;
  resend.textContent=wait?t("Renvoyer dans ","Resend in ")+wait+" s":t("Renvoyer le code","Resend code");
  return left>0;
}
export function checkCodeTime(sent,attempts,t=french){
  if(attempts>=5 || !clockState(sent).left)throw Error(t("Demandez un nouveau code.","Request a new code."));
}
export function accessError(error,t=french) {
  return error instanceof TypeError || error instanceof DOMException
    ? t("Connexion interrompue. Vérifiez votre réseau et réessayez.","Connection interrupted. Check your network and try again.")
    : error.message;
}
export function busyMessage(root,t=french){
  const box=root.querySelector(".entryWrap");
  if(!box)return ()=>{};
  const msg=document.createElement("div");
  msg.className="entryPending";
  msg.setAttribute("role","status");
  const timer=setTimeout(()=>{
    msg.textContent=t("Chargement en cours…","Loading…");
    box.append(msg);
  },400);
  return ()=>{clearTimeout(timer);msg.remove()};
}
// Brouillons de navigation seulement. Jamais de code, jeton ou accord.
export function accessDraft(key){
  const clear=()=>{try{sessionStorage.removeItem(key)}catch{}};
  return {clear,read(){
    try{
      const d=JSON.parse(sessionStorage.getItem(key));
      if(d?.until>Date.now())return d.values;
      clear();
    }catch{}
    return {};
  },save(values){
    try{sessionStorage.setItem(key,JSON.stringify({until:Date.now()+900000,values}))}catch{}
  }};
}
