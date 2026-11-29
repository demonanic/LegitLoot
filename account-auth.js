(() => {
  const config = window.LEGITLOOT_SUPABASE_CONFIG;
  const client = window.supabase?.createClient && config?.url && config?.publishableKey
    ? window.supabase.createClient(config.url, config.publishableKey)
    : null;
  const $ = (id) => document.getElementById(id);
  const status = $("auth-status"), authPanel = $("auth-panel"), playerPanel = $("player-panel");
  if (!client) {
    status.textContent = "Account service unavailable. Refresh and try again.";
    return;
  }
  const TERMS_VERSION = "1.0";
  const PRIVACY_VERSION = "1.0";
  const showMessage = (heading, message, error = false) => {
    status.replaceChildren();
    const b = document.createElement("b"); b.textContent = heading;
    const p = document.createElement("p"); p.textContent = message;
    status.append(b,p); status.classList.toggle("auth-error",error);
  };
  const switchTab = (tab) => {
    document.querySelectorAll("[data-auth-tab]").forEach(b=>b.classList.toggle("active",b.dataset.authTab===tab));
    ["signin","signup","reset","recovery"].forEach(name=>{const f=$(name+"-form");if(f)f.hidden=name!==tab;});
  };
  document.querySelectorAll("[data-auth-tab]").forEach(b=>b.addEventListener("click",()=>switchTab(b.dataset.authTab)));
  const formatUsd = cents => {
    const n=Number(cents)/100;
    return Number.isFinite(n)?n.toLocaleString("en-US",{style:"currency",currency:"USD"}):"$—";
  };
  const setWalletUnavailable = fields => {
    fields.forEach(id=>{const e=$(id);if(e)e.textContent="Unavailable";});
    if($("wallet-lootcoins-detail"))$("wallet-lootcoins-detail").textContent="The wallet summary could not be loaded. Please try again later.";
    if($("wallet-cash-detail"))$("wallet-cash-detail").textContent="No wallet values were changed.";
  };
  const loadWalletSummary = async () => {
    const fields=["wallet-lootcoins-available","wallet-cash-available","wallet-cash-pending","wallet-cash-reserved","wallet-cash-paid"];
    fields.forEach(id=>{const e=$(id);if(e)e.textContent="Loading…";});
    let timeout;
    try{
      const request=client.rpc("get_wallet_summary");
      const timeoutPromise=new Promise((_,reject)=>{timeout=window.setTimeout(()=>reject(new Error("Wallet request timed out")),12000);});
      const {data,error}=await Promise.race([request,timeoutPromise]);if(error)throw error;
      const lc=data?.lootCoins||data?.gameCredits;
      if(!data||!lc||!data.cash||lc.available==null||data.cash.availableCents==null||data.cash.pendingCents==null||data.cash.withdrawalReservedCents==null||data.cash.paidCents==null||data.cash.heldCents==null)throw new Error("Incomplete wallet response");
      const atoms=Number(lc.available);if(!Number.isFinite(atoms))throw new Error("Invalid balance");
      $("wallet-lootcoins-available").textContent=(atoms/10000).toLocaleString("en-US",{minimumFractionDigits:0,maximumFractionDigits:4})+" LC";
      $("wallet-cash-available").textContent=formatUsd(data.cash.availableCents);
      $("wallet-cash-pending").textContent=formatUsd(data.cash.pendingCents);
      $("wallet-cash-reserved").textContent=formatUsd(data.cash.withdrawalReservedCents);
      $("wallet-cash-paid").textContent=formatUsd(data.cash.paidCents);
      $("wallet-lootcoins-detail").textContent="LC is a separate platform currency, not cash and not withdrawable.";
      $("wallet-cash-detail").textContent=formatUsd(data.cash.heldCents)+" held. Pending provider funds are not available.";
    }catch(e){showMessage("WALLET SUMMARY UNAVAILABLE","Your account is signed in, but the secure wallet summary did not load. No balances were changed.",true);setWalletUnavailable(fields);}
    finally{if(timeout)window.clearTimeout(timeout);}
  };
  const loadDisputes=async()=>{
    const box=$("dispute-status-list");if(!box)return;box.textContent="Loading dispute records…";
    const {data,error}=await client.rpc("get_my_reward_disputes");
    if(error){box.textContent="Dispute records unavailable.";return;}
    box.replaceChildren();if(!data?.length){box.textContent="No reward disputes submitted.";return;}
    data.forEach(d=>{const a=document.createElement("article");a.className="notice-panel";const b=document.createElement("b");b.textContent=d.provider+" · "+d.status;const p=document.createElement("p");p.textContent=d.description;const s=document.createElement("small");s.textContent=new Date(d.createdAt).toLocaleString();a.append(b,p,s);box.append(a);});
  };
  const loadDeletionStatus=async()=>{
    const box=$("deletion-status"),cancel=$("deletion-cancel-button"),request=$("deletion-request-button");if(!box)return;
    const {data,error}=await client.rpc("account_deletion_status");if(error){box.textContent="Deletion status unavailable.";return;}
    const s=data?.status||"none";box.textContent=s==="none"?"No deletion request active.":"Deletion status: "+s+(data.scheduledFor?" · scheduled "+new Date(data.scheduledFor).toLocaleString():"")+(data.blockedReason?" · blocked: "+data.blockedReason:"");
    cancel.hidden=![ "pending","blocked"].includes(s);request.disabled=["pending","blocked","data_cleared"].includes(s);
  };
  const showSignedIn=async user=>{
    authPanel.hidden=true;playerPanel.hidden=false;$("player-email").textContent=user.email||"Authenticated player";
    showMessage("YOU ARE SIGNED IN","Your profile is connected. Wallet balances are read from the secure server-side ledger.");
    await loadWalletSummary();await loadDisputes();await loadDeletionStatus();
    try{const {data,error}=await client.from("profiles").select("display_name,username").eq("id",user.id).maybeSingle();if(!error&&data?.display_name)$("player-email").textContent=data.display_name+" · "+(user.email||"");}catch{}
  };
  $("signin-form").addEventListener("submit",async e=>{
    e.preventDefault();const b=e.currentTarget.querySelector("button[type=submit]");b.disabled=true;
    try{const {data,error}=await client.auth.signInWithPassword({email:$("signin-email").value.trim(),password:$("signin-password").value});if(error)throw error;if(data.user)await showSignedIn(data.user);}
    catch(e){showMessage("SIGN IN FAILED",e.message||"Please try again.",true);}finally{b.disabled=false;}
  });
  $("signup-form").addEventListener("submit",async e=>{
    e.preventDefault();if(!$("signup-age-consent").checked||!$("signup-policy-consent").checked){showMessage("CONSENT REQUIRED","Confirm that you are 18 or older and accept the current Terms and Privacy Policy.",true);return;}
    const b=e.currentTarget.querySelector("button[type=submit]");b.disabled=true;
    try{
      const {data,error}=await client.functions.invoke("signup-with-consent",{body:{
        email:$("signup-email").value.trim(),password:$("signup-password").value,
        displayName:$("signup-name").value.trim(),dateOfBirth:$("signup-date-of-birth").value,
        acceptTerms:true,acceptPrivacy:true,termsVersion:TERMS_VERSION,privacyVersion:PRIVACY_VERSION
      }});
      if(error)throw error;
      showMessage("CHECK YOUR EMAIL",data?.message||"Registration was received. Open your confirmation email to activate your account.");
      e.currentTarget.reset();
    }catch(e){showMessage("ACCOUNT NOT CREATED",e.message||"Please try again.",true);}finally{b.disabled=false;}
  });
  $("reset-form").addEventListener("submit",async e=>{
    e.preventDefault();const b=e.currentTarget.querySelector("button[type=submit]");b.disabled=true;
    try{const {error}=await client.auth.resetPasswordForEmail($("reset-email").value.trim(),{redirectTo:window.location.origin+"/account.html"});if(error)throw error;showMessage("CHECK YOUR EMAIL","If an account exists for that address, a password-reset link will be sent.");}
    catch(e){showMessage("RESET REQUEST FAILED",e.message||"Please try again.",true);}finally{b.disabled=false;}
  });
  $("recovery-form").addEventListener("submit",async e=>{
    e.preventDefault();const b=e.currentTarget.querySelector("button[type=submit]");b.disabled=true;
    try{const {error}=await client.auth.updateUser({password:$("recovery-password").value});if(error)throw error;e.currentTarget.reset();switchTab("signin");showMessage("PASSWORD UPDATED","Your password has been changed. Sign in with your new password.");}
    catch(e){showMessage("PASSWORD NOT UPDATED",e.message||"Please try again.",true);}finally{b.disabled=false;}
  });
  $("dispute-form")?.addEventListener("submit",async e=>{
    e.preventDefault();const b=e.currentTarget.querySelector("button");b.disabled=true;
    try{const {error}=await client.rpc("submit_reward_dispute",{p_provider:$("dispute-provider").value.trim(),p_offer_reference:$("dispute-reference").value.trim(),p_description:$("dispute-description").value.trim()});if(error)throw error;e.currentTarget.reset();showMessage("DISPUTE SUBMITTED","Your report has been recorded.");await loadDisputes();}
    catch(e){showMessage("DISPUTE FAILED",e.message||"Try again.",true);}finally{b.disabled=false;}
  });
  $("deletion-request-button")?.addEventListener("click",async()=>{
    if(!confirm("Request account deletion? A seven-day cancellation period applies. Unresolved cash balances or payout requests may block processing."))return;
    const b=$("deletion-request-button");b.disabled=true;b.textContent="SUBMITTING…";
    try{const {data,error}=await client.rpc("request_account_deletion");if(error)throw error;showMessage("DELETION REQUEST RECORDED","The cancellation period has been scheduled. You may cancel while pending.");await loadDeletionStatus();}
    catch(e){if((e.message||"").toLowerCase().includes("reauth_required")){await client.auth.signOut();playerPanel.hidden=true;authPanel.hidden=false;switchTab("signin");showMessage("SIGN IN AGAIN REQUIRED","For account security, deletion requires a fresh sign-in.",true);}else showMessage("DELETION REQUEST FAILED",e.message||"Try again.",true);}
    finally{b.textContent="REQUEST ACCOUNT DELETION";b.disabled=false;}
  });
  $("deletion-cancel-button")?.addEventListener("click",async()=>{const {error}=await client.rpc("cancel_account_deletion");if(error){showMessage("CANCELLATION FAILED",error.message,true);return;}showMessage("REQUEST CANCELLED","Your deletion request cancellation was processed.");await loadDeletionStatus();});
  $("export-data-button")?.addEventListener("click",async()=>{
    const b=$("export-data-button"),s=$("export-data-status");b.disabled=true;s.textContent="Preparing your export…";
    try{const {data,error}=await client.rpc("export_account_data");if(error)throw error;const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="legitloot-account-export.json";document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);s.textContent="Your export was prepared and downloaded.";}
    catch(e){s.textContent="Export unavailable. Please sign in again and retry.";showMessage("DATA EXPORT FAILED",e.message||"Try again.",true);}finally{b.disabled=false;}
  });
  $("signout-button").addEventListener("click",async()=>{const {error}=await client.auth.signOut();if(error){showMessage("SIGN OUT FAILED",error.message,true);return;}playerPanel.hidden=true;authPanel.hidden=false;switchTab("signin");$("signin-form").reset();showMessage("SIGNED OUT","Your session has ended.");});
  client.auth.onAuthStateChange((event,session)=>{
    if(event==="PASSWORD_RECOVERY"){playerPanel.hidden=true;authPanel.hidden=false;switchTab("recovery");showMessage("RESET LINK ACCEPTED","Choose a new password to finish recovering your account.");return;}
    if(session?.user&&event==="SIGNED_IN")showSignedIn(session.user);
    else if(event==="SIGNED_OUT"){playerPanel.hidden=true;authPanel.hidden=false;switchTab("signin");}
  });
  client.auth.getSession().then(({data,error})=>{if(error)showMessage("SESSION CHECK FAILED",error.message,true);else if(data.session?.user)showSignedIn(data.session.user);}).catch(()=>showMessage("SESSION CHECK FAILED","Refresh the page and try again.",true));
})();
