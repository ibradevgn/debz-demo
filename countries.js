import {esc} from "./ui.js";
const codes="AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(" ");
const euro=new Set("AD AT BE BG CY DE EE ES FI FR GR HR IE IT LT LU LV MC MT NL PT SI SK SM VA GF GP MQ RE YT BL MF PM".split(" "));
export function suggestedISO(code,api=false){return api?"USD":code==="GN"?"GNF":euro.has(code)?"EUR":"USD"}
const fold=v=>v.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[-’]/g," ");
export function countries(lang) {
  const names=new Intl.DisplayNames([lang],{type:"region"});
  return codes.map(code=>({code,name:names.of(code),flag:String.fromCodePoint(...[...code].map(c=>127397+c.charCodeAt(0)))})).sort((a,b)=>a.name.localeCompare(b.name,lang));
}
export function setupCountry(form,{lang,api,locked,draft,t}) {
  const list=countries(lang), search=form.querySelector("#findCountry"), results=form.querySelector(".countryResults");
  const select=form.elements.iso, hidden=form.elements.country;
  let manual=locked || draft.manual;
  const save=()=>draft.store({country:hidden.value,iso:select.value,manual:!!manual});
  const choose=item=>{
    hidden.value=item?.code || "";
    search.value=item?item.flag+" "+item.name:"";
    if(!manual)select.value=suggestedISO(item?.code || new Intl.Locale(navigator.language).region,api);
    results.hidden=true;
    search.setCustomValidity("");
    search.removeAttribute("aria-invalid");
    search.removeAttribute("aria-describedby");
    search.closest("label").querySelector(".fieldError")?.remove();
  };
  choose(list.find(item=>item.code===draft.country));
  // Devise gardée (panier déjà rempli ou devise choisie à la main) : le texte ne promet pas un changement de prix.
  if(locked && !api){
    const aide=form.querySelector(".aideChamp"), noms={USD:t("dollars","US dollars"),EUR:t("euros","euros"),GNF:t("francs guinéens","Guinean francs")};
    if(aide && noms[select.value]) aide.textContent=t(`Les prix restent en ${noms[select.value]}. Vous pourrez changer de devise depuis le haut de l’écran.`,`Prices stay in ${noms[select.value]}. You can change currency from the top of the screen.`);
  }
  if(!api && draft.manual && ["USD","EUR"].includes(draft.iso))select.value=draft.iso;
  select.onchange=()=>{manual=true;save()};
  function show(){
    const term=hidden.value?"":fold(search.value.trim());
    const matches=list.filter(x=>fold(x.name).includes(term)||x.code.toLowerCase()===term);
    results.innerHTML=matches.map(x=>`<button type="button" data-region="${x.code}">${x.flag} ${esc(x.name)}</button>`).join("") || '<small>'+t("Aucun pays trouvé","No country found")+'</small>';
    results.hidden=false;
    results.scrollTop=0;
    // Clavier ouvert : remonter le champ pour que la liste des pays ne passe pas derrière le clavier.
    requestAnimationFrame(()=>{
      const v=window.visualViewport, bas=(v?.offsetTop??0)+(v?.height??innerHeight)-8;
      const liste=results.getBoundingClientRect(), haut=search.closest("label").getBoundingClientRect().top-(v?.offsetTop??0)-8;
      if(liste.bottom>bas && haut>0) scrollBy(0,Math.min(liste.bottom-bas,haut));
    });
  }
  search.onfocus=()=>{search.select();show()};
  search.onclick=show;
  search.oninput=()=>{
    hidden.value="";
    const value=search.value.trim();
    const exact=list.find(item=>fold(item.name)===fold(value));
    if(exact || !value){choose(exact);save();if(!value)show();return}
    search.setCustomValidity(t("Choisissez un pays dans la liste.","Choose a country from the list."));
    show();
  };
  search.onkeydown=e=>{
    if(e.key==="Escape")results.hidden=true;
    if(e.key==="ArrowDown" || (e.key==="Enter" && !results.hidden)){
      e.preventDefault();
      const first=results.querySelector("button");
      if(e.key==="Enter")first?.click();else first?.focus();
    }
  };
  results.onclick=e=>{
    const item=list.find(x=>x.code===e.target.dataset.region);
    if(item){choose(item);save();select.focus({preventScroll:true})}
  };
  results.parentElement.onfocusout=e=>{
    if(!results.parentElement.contains(e.relatedTarget))results.hidden=true;
  };
  results.onmousedown=e=>e.preventDefault();
}
