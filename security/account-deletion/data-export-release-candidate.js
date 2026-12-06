/*
 * WORKNELY V7.21.3.6-rc.3
 * PERSONAL DATA EXPORT ENGINE
 * Authenticated Data Portability
 * Owner-Scoped Database Access
 * International Export Messages
 * Read-Only Architecture
 *
 * WORKNELY — PEOPLE TECHNOLOGY
 */

(() => {

  "use strict";

  const VERSION = "7.21.3.6-rc.3";
  // Isolated candidate: not loaded by index. P6 and independent harness pending.
  // Session marker is memory-only; refresh conservatively invalidates. Not server session proof.
  const REQUEST_MS=15000, PREPARATION_MS=120000, EXPIRY_MS=120000;
  const clock=()=>performance.now();
  let operation=null, sessionMarker=null;
  function bounded(op,start) {
    return new Promise((resolve,reject)=>{
      if(operation!==op || op.cancelled || op.generation!==generation) {reject(new Error("SESSION_CHANGED"));return;}
      const requestDeadline=Math.min(clock()+REQUEST_MS,op.deadline);
      const remaining=requestDeadline-clock();
      if(remaining<=0){reject(new Error("EXPORT_FAILED"));return;}
      const controller=new AbortController();
      let done=false;
      const finish=(error,value)=>{
        if(done)return;
        done=true;clearTimeout(timer);op.abort=null;
        if(error)reject(error);else resolve(value);
      };
      const stop=()=>{controller.abort();finish(new Error("EXPORT_FAILED"));};
      const timer=setTimeout(stop,remaining);
      op.abort=stop;
      Promise.resolve().then(()=>{if(!done)return start(controller.signal);}).then(value=>{
        if(clock()>=requestDeadline || op.cancelled || op.generation!==generation)stop();
        else finish(null,value);
      },error=>finish(error));
    });
  }
  function cancelExport(){invalidate();}
  function marker(session){return typeof session?.access_token==="string" && session.access_token ? session.access_token:null;}
  const EXPORT_COLUMNS = Object.freeze({
    resumes: "id,user_id,title,content,created_at,updated_at,design",
    career_analyses: "id,user_id,analysis_type,target_role,language,score,result,engine_version,created_at",
    job_applications: "id,user_id,company,job_title,location,job_url,employment_type,work_mode,status,applied_at,interview_at,follow_up_at,notes,created_at,updated_at"
  });


  const PAGE_SIZE = 100;
  const MAX_ROWS = 50000;
  const MAX_BYTES = 20 * 1024 * 1024;
  const MAX_PAGES=1503, MAX_DEPTH=16, MAX_NODES=100000;
  // P4: per-row JSON node/depth budget, global compact UTF-8 budget.
  // Lexical ID ordering is conservative; database type/collation/uniqueness require live evidence.
  // Provider response allocation and synchronous serialization cannot be preempted by JS timers.
  // User-authored nested content is not a universal secret-detection surface.
  const encoder=new TextEncoder();
  const byteSize=value=>encoder.encode(value).byteLength;
  function plain(value){
    return value!==null && typeof value==="object" &&
      [Object.prototype,null].includes(Object.getPrototypeOf(value));
  }
  function ownValue(value,key){
    const d=Object.getOwnPropertyDescriptor(value,key);
    if(!d?.enumerable || !Object.hasOwn(d,"value"))fail("EXPORT_FAILED");
    return d.value;
  }
  function cloneJson(value,budget,depth=0,seen=new Set()){
    if(++budget.nodes>MAX_NODES || depth>MAX_DEPTH)fail("EXPORT_LIMIT");
    if(value===null || typeof value==="boolean")return value;
    if(typeof value==="string"){
      if(value.length>MAX_BYTES || (budget.text+=byteSize(value))>MAX_BYTES)fail("EXPORT_LIMIT");
      return value;
    }
    if(typeof value==="number" && Number.isFinite(value))return value;
    if(typeof value!=="object" || seen.has(value))fail("EXPORT_FAILED");
    seen.add(value);
    try{
      if(Array.isArray(value)){
        if(value.length>MAX_NODES || Reflect.ownKeys(value).length!==value.length+1)fail("EXPORT_FAILED");
        const out=[];
        for(let i=0;i<value.length;i++)out.push(cloneJson(ownValue(value,String(i)),budget,depth+1,seen));
        return out;
      }
      if(!plain(value))fail("EXPORT_FAILED");
      const out=Object.create(null);
      for(const key of Reflect.ownKeys(value)){
        if(typeof key!=="string" || ["__proto__","constructor","prototype"].includes(key))fail("EXPORT_FAILED");
        if(key.length>MAX_BYTES || (budget.text+=byteSize(key))>MAX_BYTES)fail("EXPORT_LIMIT");
        out[key]=cloneJson(ownValue(value,key),budget,depth+1,seen);
      }
      return out;
    }finally{seen.delete(value);}
  }
  function projectRow(raw,table,uid){
    if(!plain(raw))fail("EXPORT_FAILED");
    const keys=EXPORT_COLUMNS[table].split(",");
    const actual=Reflect.ownKeys(raw);
    if(actual.length!==keys.length || actual.some(k=>!keys.includes(k)))fail("EXPORT_FAILED");
    const row=Object.create(null), budget={nodes:0,text:0};
    for(const key of keys)row[key]=cloneJson(ownValue(raw,key),budget);
    if(row.user_id!==uid || typeof row.id!=="string" || !row.id.trim() || row.id.length>1024 || /[\x00-\x1f\x7f]/.test(row.id))fail("EXPORT_FAILED");
    return row;
  }
  const preparedDiscards = new Set();

  const TABLES = Object.freeze([
    "resumes",
    "career_analyses",
    "job_applications"
  ]);

  const LANGUAGES = Object.freeze([
    "en", "ro", "it", "de", "fr", "es"
  ]);

  const MESSAGES = Object.freeze({

    en: {
      AUTH_REQUIRED: "Please sign in.",
      RECOVERY_ACTIVE: "Finish account recovery first.",
      EXPORT_BUSY: "An export is already running.",
      EXPORT_FAILED: "Unable to export your data.",
      SESSION_CHANGED: "Your session has changed.",
      EXPORT_LIMIT: "The export exceeds the supported size.",
      EXPORT_READY: "Your data is ready to download.",
      DOWNLOAD_FAILED: "Unable to prepare the download.",
      CLIENT_UNAVAILABLE: "The data service is unavailable.",
      CONSENT_REQUIRED: "Confirm your export request."
    },

    ro: {
      AUTH_REQUIRED: "Autentifică-te mai întâi.",
      RECOVERY_ACTIVE: "Finalizează recuperarea contului.",
      EXPORT_BUSY: "Un export este deja în desfășurare.",
      EXPORT_FAILED: "Datele nu au putut fi exportate.",
      SESSION_CHANGED: "Sesiunea ta s-a schimbat.",
      EXPORT_LIMIT: "Exportul depășește dimensiunea acceptată.",
      EXPORT_READY: "Datele tale sunt pregătite pentru descărcare.",
      DOWNLOAD_FAILED: "Descărcarea nu a putut fi pregătită.",
      CLIENT_UNAVAILABLE: "Serviciul de date nu este disponibil.",
      CONSENT_REQUIRED: "Confirmă solicitarea de export."
    },

    it: {
      AUTH_REQUIRED: "Accedi al tuo account.",
      RECOVERY_ACTIVE: "Completa il recupero dell'account.",
      EXPORT_BUSY: "Un'esportazione è già in corso.",
      EXPORT_FAILED: "Impossibile esportare i dati.",
      SESSION_CHANGED: "La sessione è cambiata.",
      EXPORT_LIMIT: "L'esportazione supera il limite consentito.",
      EXPORT_READY: "I tuoi dati sono pronti.",
      DOWNLOAD_FAILED: "Impossibile preparare il download.",
      CLIENT_UNAVAILABLE: "Il servizio dati non è disponibile.",
      CONSENT_REQUIRED: "Conferma la richiesta di esportazione."
    },

    de: {
      AUTH_REQUIRED: "Bitte melde dich an.",
      RECOVERY_ACTIVE: "Schließe die Kontowiederherstellung ab.",
      EXPORT_BUSY: "Ein Export läuft bereits.",
      EXPORT_FAILED: "Daten konnten nicht exportiert werden.",
      SESSION_CHANGED: "Deine Sitzung wurde geändert.",
      EXPORT_LIMIT: "Der Export überschreitet das Limit.",
      EXPORT_READY: "Deine Daten stehen zum Download bereit.",
      DOWNLOAD_FAILED: "Download konnte nicht vorbereitet werden.",
      CLIENT_UNAVAILABLE: "Der Datendienst ist nicht verfügbar.",
      CONSENT_REQUIRED: "Bestätige deine Exportanfrage."
    },

    fr: {
      AUTH_REQUIRED: "Veuillez vous connecter.",
      RECOVERY_ACTIVE: "Terminez la récupération du compte.",
      EXPORT_BUSY: "Une exportation est déjà en cours.",
      EXPORT_FAILED: "Impossible d'exporter les données.",
      SESSION_CHANGED: "Votre session a changé.",
      EXPORT_LIMIT: "L'exportation dépasse la limite autorisée.",
      EXPORT_READY: "Vos données sont prêtes.",
      DOWNLOAD_FAILED: "Impossible de préparer le téléchargement.",
      CLIENT_UNAVAILABLE: "Le service de données est indisponible.",
      CONSENT_REQUIRED: "Confirmez votre demande d'exportation."
    },

    es: {
      AUTH_REQUIRED: "Inicia sesión.",
      RECOVERY_ACTIVE: "Completa la recuperación de la cuenta.",
      EXPORT_BUSY: "Ya hay una exportación en curso.",
      EXPORT_FAILED: "No se pudieron exportar los datos.",
      SESSION_CHANGED: "Tu sesión ha cambiado.",
      EXPORT_LIMIT: "La exportación supera el límite permitido.",
      EXPORT_READY: "Tus datos están listos.",
      DOWNLOAD_FAILED: "No se pudo preparar la descarga.",
      CLIENT_UNAVAILABLE: "El servicio de datos no está disponible.",
      CONSENT_REQUIRED: "Confirma tu solicitud de exportación."
    }

  });

  let client = null;
  let subscription = null;
  let owner = null;
  let generation = 0;
  let busy = false;
  let recovery = false;
  let suspended = false;

  const objectUrls = new Set();
  const urlTimers = new Map();
  let handoffBusy = null;

  function getLanguage() {

    const value =
      window.WorknelyLocalization?.getLanguage?.() ||
      document.getElementById("language")?.value ||
      document.documentElement.lang ||
      "en";

    const language = String(value)
      .toLowerCase()
      .split("-")[0];

    return LANGUAGES.includes(language)
      ? language
      : "en";

  }

  function t(code) {

    return MESSAGES[getLanguage()][code] ||
      MESSAGES.en[code] ||
      MESSAGES.en.EXPORT_FAILED;

  }

  function fail(code) {

    const error = new Error(code);
    error.code = code;

    throw error;

  }

  function safeError(error) {

    const code = error?.code;

    return Object.prototype.hasOwnProperty.call(
      MESSAGES.en,
      code
    ) ? code : "EXPORT_FAILED";

  }

  function getClient() {

    const candidate = window.worknelySupabase;

    if (
      !candidate ||
      typeof candidate.from !== "function" ||
      typeof candidate.auth?.getUser !== "function" || typeof candidate.auth?.getSession !== "function" || typeof candidate.auth?.onAuthStateChange !== "function"
    ) {
      return null;
    }

    return candidate;

  }

  function revokeUrl(url) {
    const timer=urlTimers.get(url);
    if(timer!==undefined)clearTimeout(timer);
    urlTimers.delete(url);
    objectUrls.delete(url);
    try { URL.revokeObjectURL(url); } catch { /* browser cleanup best effort */ }
  }
  function releaseUrls() {
    for(const url of objectUrls)revokeUrl(url);
  }

  function invalidate() {

    generation += 1;
    if(handoffBusy){const previous=handoffBusy;handoffBusy=null;previous.cancel();}
    if(operation){const old=operation;operation=null;old.cancelled=true;old.abort?.();busy=false;}
    for (const discard of preparedDiscards) discard();
    preparedDiscards.clear();
    releaseUrls();

  }

  function bindAuthentication() {

    const next = getClient();

    if (!next) { invalidate(); sessionMarker=null; owner=null; return false; }

    if (client === next && subscription) {
      return true;
    }

    subscription?.unsubscribe?.();

    invalidate();

    client = next;
    sessionMarker=null;
    owner = null;
    recovery = false;

    const boundClient=client;
    const result = client.auth.onAuthStateChange(
      (event, session) => {

        if(client!==boundClient || getClient()!==boundClient)return;
        const nextOwner=session?.user?.id || null;
        const nextMarker=marker(session);
        const changed=nextMarker!==sessionMarker;
        sessionMarker=nextMarker;

        if (event === "PASSWORD_RECOVERY") {

          recovery = true;
          owner = nextOwner;
          invalidate();

          return;

        }

        if (event === "SIGNED_OUT") {

          recovery = false;
          owner = null;
          invalidate();

          return;

        }

        if (nextOwner !== owner || changed || ["SIGNED_IN","TOKEN_REFRESHED","USER_UPDATED"].includes(event)) {

          owner = nextOwner;
          invalidate();

        }

      }
    );

    subscription =
      result?.data?.subscription || null;

    return Boolean(subscription);

  }

  function assertContext(context) {

    const update = document.getElementById("wnUpdatePassword");
    if (recovery || (update && !update.hidden)) {
      fail("RECOVERY_ACTIVE");
    }

    if (
      suspended ||
      context.generation !== generation ||
      context.client !== client || context.client !== getClient() || !sessionMarker || context.marker !== sessionMarker ||
      context.userId !== owner
    ) {
      fail("SESSION_CHANGED");
    }

  }

  async function verifyIdentity(context) {

    assertContext(context);

    const { data, error } =
      await bounded(context.op,()=>context.client.auth.getUser(context.marker));

    assertContext(context);

    if (
      error ||
      !data?.user ||
      data.user.id !== context.userId
    ) {
      fail("SESSION_CHANGED");
    }

    const session=await bounded(context.op,()=>context.client.auth.getSession());
    assertContext(context);
    if(session.error || session.data?.session?.user?.id!==context.userId || marker(session.data?.session)!==context.marker)fail("SESSION_CHANGED");
    return data.user;

  }

  async function getContext(expectedUserId,op) {

    if (!bindAuthentication()) {
      fail("CLIENT_UNAVAILABLE");
    }

    if (recovery) {
      fail("RECOVERY_ACTIVE");
    }

    const currentClient = client;

    const { data, error } =
      await bounded(op,()=>currentClient.auth.getUser());

    if (error || !data?.user?.id) {
      fail("AUTH_REQUIRED");
    }

    if (
      suspended ||
      recovery ||
      currentClient !== client ||
      (owner && owner !== data.user.id)
    ) {
      fail("SESSION_CHANGED");
    }

    if (
      typeof expectedUserId !== "string" ||
      expectedUserId !== data.user.id
    ) {
      fail("SESSION_CHANGED");
    }

    const session=await bounded(op,()=>currentClient.auth.getSession());
    const currentMarker=marker(session.data?.session);
    if(session.error || !currentMarker || session.data?.session?.user?.id!==data.user.id || op.generation!==generation || op.cancelled || (sessionMarker && sessionMarker!==currentMarker))fail("SESSION_CHANGED");
    sessionMarker=currentMarker;
    owner = data.user.id;

    const context = {
      op, marker:currentMarker,
      client: currentClient,
      userId: data.user.id,
      generation
    };

    await verifyIdentity(context);

    return context;

  }

  /*
   * Read only records belonging to the
   * authenticated user.
   *
   * Keyset pagination prevents the usual
   * default API row limit from silently
   * truncating the export.
   */

  async function readTable(context, table) {

    if (!TABLES.includes(table)) {
      fail("EXPORT_FAILED");
    }

    const rows = [];
    let bytes = 0;

    let cursor = null;
    const seenIds=new Set();

    while (true) {

      assertContext(context);

      if(++context.op.pages>MAX_PAGES || clock()>=context.op.deadline)fail("EXPORT_LIMIT");
      let query = context.client
        .from(table)
        .select(EXPORT_COLUMNS[table])
        .eq("user_id", context.userId)
        .order("id", { ascending: true })
        .limit(PAGE_SIZE);

      if (cursor !== null) {

        query = query.gt("id", cursor);

      }

      await verifyIdentity(context);
      const { data, error } = await bounded(context.op,signal=>typeof query.abortSignal==="function"?query.abortSignal(signal):query);
      await verifyIdentity(context);

      assertContext(context);

      if (error || !Array.isArray(data)) {
        fail("EXPORT_FAILED");
      }

      if(data.length>PAGE_SIZE || Reflect.ownKeys(data).length!==data.length+1)fail("EXPORT_FAILED");
      if(data.length===0)break;
      for(let i=0;i<data.length;i++){
        assertContext(context);
        if(clock()>=context.op.deadline)fail("EXPORT_FAILED");
        if(rows.length>=MAX_ROWS)fail("EXPORT_LIMIT");
        const row=projectRow(ownValue(data,String(i)),table,context.userId);
        if(seenIds.has(row.id) || (cursor!==null && row.id<=cursor))fail("EXPORT_FAILED");
        const size=byteSize(JSON.stringify(row));
        if(bytes+size>MAX_BYTES || context.op.totalBytes+size>MAX_BYTES)fail("EXPORT_LIMIT");
        bytes+=size;context.op.totalBytes+=size;
        seenIds.add(row.id);cursor=row.id;rows.push(row);
      }

    }

    await verifyIdentity(context);

    return rows;

  }

  /*
   * Never export the complete Supabase
   * authentication object.
   *
   * Only explicitly selected account
   * fields are included.
   */

  function buildProfile(user) {
    if(!plain(user))fail("EXPORT_FAILED");
    const out=Object.create(null);
    for(const key of ["id","email","created_at","updated_at","email_confirmed_at","last_sign_in_at"]){
      const d=Object.getOwnPropertyDescriptor(user,key);
      const value=d?ownValue(user,key):null;
      if(value!==null && (typeof value!=="string" || value.length>MAX_BYTES))fail("EXPORT_FAILED");
      out[key]=value || null;
    }
    if(!out.id)fail("EXPORT_FAILED");
    if(byteSize(JSON.stringify(out))>MAX_BYTES)fail("EXPORT_LIMIT");
    return out;
  }

  function buildDocument(user, datasets) {

    return {

      application: "Worknely",

      export_engine_version: VERSION,

      format_version: "1.0",

      exported_at: new Date().toISOString(),

      language: getLanguage(),

      scope: "authenticated_user_application_data",

      account: buildProfile(user),

      summary: {

        resumes: datasets.resumes.length,

        career_analyses:
          datasets.career_analyses.length,

        job_applications:
          datasets.job_applications.length

      },

      data: {

        resumes: datasets.resumes,

        career_analyses:
          datasets.career_analyses,

        job_applications:
          datasets.job_applications

      },

      limitations: [

        "This export contains the supported application tables and selected account fields.",

        "Authentication credentials, session tokens and server secrets are excluded.",

        "Local browser data, service logs and backups are not included.",

        "Records are collected through separate read requests, not an atomic database snapshot."

      ]

    };

  }

  function createDownload(documentData) {

    const json = JSON.stringify(
      documentData,
      null,
      2
    );

    if(byteSize(json)>MAX_BYTES)fail("EXPORT_LIMIT");
    const blob = new Blob(
      [json],
      {
        type: "application/json;charset=utf-8"
      }
    );

    if (blob.size > MAX_BYTES) fail("EXPORT_LIMIT");

    const date = new Date()
      .toISOString()
      .slice(0, 10);

    return {

      blob,

      filename:
        "worknely-personal-data-" +
        date +
        ".json",

      size: blob.size

    };

  }

  /*
   * Export requires an explicit user
   * request and the expected account ID.
   */

  async function prepareExport(options = {}) {
    try {
      if(!options || typeof options!=="object" || ![Object.prototype,null].includes(Object.getPrototypeOf(options)))fail("CONSENT_REQUIRED");
      const copy=Object.create(null);
      for(const key of Reflect.ownKeys(options)){
        const d=Object.getOwnPropertyDescriptor(options,key);
        if(!["consent","expectedUserId"].includes(key)||!d?.enumerable||!Object.hasOwn(d,"value"))fail("CONSENT_REQUIRED");
        copy[key]=d.value;
      }
      return await prepareInternal(copy);
    }catch(error){const code=safeError(error);return {ok:false,code,message:t(code)};}
  }
  async function prepareInternal(options) {

    if (options.consent !== true) {

      return {
        ok: false,
        code: "CONSENT_REQUIRED",
        message: t("CONSENT_REQUIRED")
      };

    }

    if (busy || handoffBusy) {

      return {
        ok: false,
        code: "EXPORT_BUSY",
        message: t("EXPORT_BUSY")
      };

    }

    if(!bindAuthentication())fail("CLIENT_UNAVAILABLE");
    invalidate();
    busy = true;
    const op={generation,deadline:clock()+PREPARATION_MS,cancelled:false,abort:null,pages:0,totalBytes:0};
    operation=op;

    try {

      const context = await getContext(
        options.expectedUserId,op
      );

      const datasets = {};

      for (const table of TABLES) {

        datasets[table] = await readTable(
          context,
          table
        );

      }

      const user = await verifyIdentity(
        context
      );

      const documentData = buildDocument(
        user,
        datasets
      );

      const file = createDownload(
        documentData
      );

      assertContext(context);

      /*
       * Keep the prepared Blob in a
       * private closure. The caller
       * receives a guarded download action.
       */

      // P5: final verification already completed; synchronous gesture handoff only.
      // No claim of immediate remote revocation, OS cancellation or saved file.
      let preparedBlob=file.blob;
      file.blob=null;
      let consumed=false, discarded=false, downloading=false;
      let expiryTimer=null;
      if(clock()>=op.deadline || op.cancelled)fail("EXPORT_FAILED");
      const expiresAt=clock()+EXPIRY_MS;
      const wallExpiresAt=Date.now()+EXPIRY_MS;
      function expired(){return clock()>=expiresAt || Date.now()>=wallExpiresAt;}
      function discard(){
        if(discarded)return;
        discarded=true;
        preparedBlob=null;
        if(expiryTimer!==null)clearTimeout(expiryTimer);
        expiryTimer=null;
        preparedDiscards.delete(discard);
        // A successfully clicked anchor retains its URL only for bounded browser handoff.
        // Global invalidation revokes it immediately; failed handoff revokes in finally.
      }
      expiryTimer=setTimeout(discard,EXPIRY_MS);
      preparedDiscards.add(discard);
      function guard(){
        assertContext(context);
        if(discarded || expired())fail("DOWNLOAD_FAILED");
      }
      async function download(){
        if(downloading || handoffBusy)return {ok:false,code:"EXPORT_BUSY",message:t("EXPORT_BUSY")};
        if(consumed || discarded || !preparedBlob || expired()){
          discard();
          return {ok:false,code:"DOWNLOAD_FAILED",message:t("DOWNLOAD_FAILED")};
        }
        downloading=true;
        let cancelHandoff;
        const cancelled=new Promise((_,reject)=>{cancelHandoff=()=>reject(new Error("DOWNLOAD_FAILED"));});
        // Observe cancellation even if synchronous browser code invalidates before share.
        cancelled.catch(()=>{});
        const handoff={cancel:cancelHandoff};
        handoffBusy=handoff;
        let url=null,link=null,initiated=false;
        try{
          guard();
          // Consume before invoking any browser APIs, including canShare.
          consumed=true;
          const blob=preparedBlob;
          preparedBlob=null;
          if(typeof File==="function" && typeof navigator.share==="function" && typeof navigator.canShare==="function"){
            const shareFile=new File([blob],file.filename,{type:"application/json"});
            let supported=false;
            try{supported=navigator.canShare({files:[shareFile]});}catch{}
            guard();
            if(supported){
              // No await before share: preserve transient user activation.
              await Promise.race([navigator.share({files:[shareFile]}),cancelled]);
              guard();
              return {ok:true,initiated:true,method:"native-share"};
            }
          }
          guard();
          url=URL.createObjectURL(blob);
          objectUrls.add(url);
          guard();
          link=document.createElement("a");
          link.href=url;link.download=file.filename;link.rel="noopener";link.style.display="none";
          document.body.appendChild(link);
          guard();
          link.click();
          initiated=true;
          guard();
          urlTimers.set(url,setTimeout(()=>revokeUrl(url),60000));
          return {ok:true,initiated:true,method:"browser-download"};
        }catch{
          // Native share rejection (including AbortError) consumes capability.
          // Never fall back to download after a rejected share or expose raw errors.
          return {ok:false,code:"DOWNLOAD_FAILED",message:t("DOWNLOAD_FAILED")};
        }finally{
          try{if(link)link.remove();}catch{}
          if(url && (!initiated || !urlTimers.has(url)))revokeUrl(url);
          discard();
          downloading=false;if(handoffBusy===handoff)handoffBusy=null;
        }
      }

      return Object.freeze({

        ok: true,

        filename: file.filename,

        size: file.size,

        counts: Object.freeze({
          ...documentData.summary
        }),

        message: t("EXPORT_READY"),

        download,

        discard

      });

    } catch (error) {

      const code = safeError(error);

      return {

        ok: false,

        code,

        message: t(code)

      };

    } finally {

      if(operation===op){operation=null;busy=false;}

    }

  }

  function getState() {

    return {

      version: VERSION,

      authenticated:
        Boolean(owner) && !recovery,

      busy,

      recoveryMode: recovery,

      suspended,

      clientAvailable:
        Boolean(getClient()),

      supportedLanguages:
        [...LANGUAGES],

      supportedTables:
        [...TABLES],

      readOnly: true,

      automaticExport: false,

      localDataStorage: false,

      format: "JSON",
      nativeShareSupported: typeof navigator.share === "function" && typeof navigator.canShare === "function",
      preparedExportLifetimeSeconds: 120,
      maximumFileBytes: MAX_BYTES

    };

  }

  /*
   * Internal checks.
   * No database reads or writes.
   */

  function selfTest(expectedRelease = "7.21.3.6-rc.3") {

    const results = [];

    function check(name, condition) {

      results.push({
        name,
        passed: Boolean(condition)
      });

    }

    const profile = buildProfile({

      id: "test-user",

      email: "test@example.com",

      access_token: "secret",

      refresh_token: "secret",

      password: "secret",

      app_metadata: {
        secret: "test"
      }

    });

    const datasets = {

      resumes: [],

      career_analyses: [],

      job_applications: []

    };

    const documentData = buildDocument(
      profile,
      datasets
    );

    check(
      "Version",
      VERSION === expectedRelease
    );

    check(
      "Six languages",
      LANGUAGES.length === 6
    );

    check(
      "Three application tables",
      TABLES.length === 3
    );

    check(
      "Translation coverage",
      LANGUAGES.every(language =>
        Object.keys(MESSAGES.en).every(
          key => Boolean(
            MESSAGES[language][key]
          )
        )
      )
    );

    check(
      "Account ID included",
      profile.id === "test-user"
    );

    check(
      "Email included",
      profile.email === "test@example.com"
    );

    check(
      "Access token excluded",
      !("access_token" in profile)
    );

    check(
      "Refresh token excluded",
      !("refresh_token" in profile)
    );

    check(
      "Password excluded",
      !("password" in profile)
    );

    check(
      "Private auth metadata excluded",
      !("app_metadata" in profile)
    );

    check(
      "Export format",
      documentData.format_version === "1.0"
    );

    check(
      "Empty resumes count",
      documentData.summary.resumes === 0
    );

    check(
      "Empty career count",
      documentData.summary.career_analyses === 0
    );

    check(
      "Empty applications count",
      documentData.summary.job_applications === 0
    );

    check(
      "Read-only configuration",
      getState().readOnly === true
    );

    check(
      "No automatic export",
      getState().automaticExport === false
    );

    check(
      "No local data storage",
      getState().localDataStorage === false
    );

    return {

      version: VERSION,

      total: results.length,

      passed: results.filter(
        result => result.passed
      ).length,

      failed: results.filter(
        result => !result.passed
      ).length,

      results,

      databaseTested: false,

      browserDownloadTested: false

    };

  }

  function initialize() {

    if (!suspended) {

      bindAuthentication();

    }

  }

  window.addEventListener(
    "pagehide",
    () => {

      suspended = true;

      invalidate();

    }
  );

  window.addEventListener(
    "pageshow",
    () => {

      suspended = false;

      initialize();

    }
  );

  window.WorknelyDataExportReleaseCandidate =
    Object.freeze({

      version: VERSION,

      prepareExport,
      cancelExport,

      getState,

      getLanguage,

      translate: t,

      initialize,

      selfTest

    });

  document.dispatchEvent(
    new CustomEvent(
      "worknely:dataexportcandidateready",
      {
        detail: {
          version: VERSION
        }
      }
    )
  );

})();

/*
 * END WORKNELY V7.21.3.6-rc.3
 * PERSONAL DATA EXPORT ENGINE
 * WORKNELY — PEOPLE TECHNOLOGY
 */
