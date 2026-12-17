/* ============================================================
   app.js — صفحة واحدة: كل الأقسام ظاهرة، وبعد «سماح» تتملى وحدها.
   ============================================================ */
(function () {
  const AW = window.AW, cfg = AW.cfg;
  const $ = (s) => document.querySelector(s);
  const col = {};
  const state = AW.state;
  let anonJoinSent = false;

  /* ---------- تذييل ---------- */
  (function foot() {
    const el = $("#footTrainer");
    if (el) el.innerHTML = '<a href="' + AW.esc(cfg.TRAINER_LINK || "#") + '" target="_blank" rel="noopener">' +
      AW.esc(cfg.TRAINER_NAME || "") + "</a>" + (cfg.TRAINER_TITLE ? " — " + AW.esc(cfg.TRAINER_TITLE) : "");
  })();

  /* ---------- إرسال للمدرب ---------- */
  function ensureIds() {
    if (!state.sid) { state.sid = AW.rand(8); state.token = AW.rand(16); AW.LS.set("sid", state.sid); AW.LS.set("token", state.token); }
  }
  function buildRec() {
    const f = col.fp || {}, n = col.net || {};
    return {
      sid: state.sid, token: state.token, name: state.name || "", ts: new Date().toISOString(),
      device: { screen: f.screen || "", tz: f.tz || "", cores: f.cores || "", mem: f.mem || "", platform: f.platform || "",
        ua: (f.ua || "").slice(0, 180), gpu: f.webglRenderer || "", fpId: f.id || "" },
      net: { ip: n.ip || "", isp: n.isp || "", country: n.country || "", vpn: n.vpnHint || "" },
      rtc: (col.rtc || []).join(", "),
      camera: !!col.camera, photo: col.photoThumb || "",
      score: col.exposure != null ? col.exposure : null,
      quiz: null, pre: null, post: null,
      phish: !!col.phishClicked
    };
  }
  let t = null;
  function push(now) {
    if (!AW.backendReady() || !state.joined) return;
    clearTimeout(t);
    t = setTimeout(async () => {
      try {
        if (state.consent) await AW.backend({ action: "push", rec: buildRec() });
        else if (!anonJoinSent) { anonJoinSent = true; await AW.backend({ action: "anon", kind: "join" }); }
      } catch (e) {}
    }, now ? 0 : 500);
  }

  const kv = (rows) => rows.map((r) => '<span class="k">' + AW.esc(r[0]) + '</span><span class="v">' + AW.esc(r[1]) + "</span>").join("");

  /* ---------- ١) ما يُعرف بدون إذن ---------- */
  async function fillKnow() {
    const fp = AW.fp(); col.fp = fp;
    const bat = await AW.battery(); if (bat) col.battery = bat;
    const net = await AW.network(); col.net = net;
    $("#fpKv").innerHTML = kv([
      ["البصمة", fp.id], ["الرسم", fp.canvas], ["كرت الرسوم", fp.webglRenderer],
      ["الشاشة", fp.screen], ["المنطقة الزمنية", fp.tz], ["اللغات", fp.langs],
      ["المعالج", String(fp.cores) + " نواة"], ["المنصة", fp.platform],
      ["البطارية", bat ? bat.level + "%" + (bat.charging ? " (تشحن)" : "") : "غير متاح"]
    ]);
    $("#netKv").innerHTML = kv([
      ["IP", net.ip || "—"], ["المزوّد", net.isp || "—"], ["المكان", net.country || "—"],
      ["ASN", (net.asn || "—") + (net.vpnHint ? " · " + net.vpnHint : "")],
      ["WebRTC", (col.rtc && col.rtc.length ? col.rtc.join(", ") : "مخفي")]
    ]);
    $("#fpHint").textContent = net.vpnHint
      ? "الشبكة تبدو VPN أو استضافة: تخفي المصدر ولا تخفي البصمة."
      : "هذه القيم لا تحتاج موافقة: تُقرأ بمجرد فتح الصفحة.";
    col.rtc = await AW.rtcIps();
    push();
  }

  /* ---------- ٢) الكاميرا ---------- */
  async function record() {
    const wrap = $("#recWrap"), msg = $("#recMsg"), b = $("#btnRec");
    if (col.cameraPerm === "blocked") { msg.textContent = "أنت منعت الكاميرا — وهذا حقك، وهذا الفرق بين الإذن وعدمه."; return; }
    b.disabled = true; msg.textContent = "نسجّل ٥ ثوانٍ…";
    try {
      const r = await AW.record5s((x) => { msg.textContent = x; });
      const v = document.createElement("video");
      v.src = URL.createObjectURL(r.blob); v.controls = true; v.playsInline = true;
      const shell = document.createElement("div"); shell.className = "media-shell";
      shell.appendChild(v);
      const wm = document.createElement("div"); wm.className = "wm"; wm.textContent = "TRAINING"; shell.appendChild(wm);
      wrap.innerHTML = ""; wrap.appendChild(shell);
      await v.play().catch(() => {});
      col.camera = true;
      msg.innerHTML = "سجّلتك. <strong>الموقع الخبيث لا يعرض لك هذا أبدًا.</strong>";
      push();
    } catch (e) {
      msg.textContent = "تعذّر التسجيل: " + e.message;
    } finally { b.disabled = false; }
  }

  /* ---------- ٣) الموقع ---------- */
  function locate() {
    if (col.geoPerm === "blocked") { $("#geoKv").innerHTML = kv([["الحالة", "رفضت — لا إحداثيات"]]); return; }
    if (!navigator.geolocation) { $("#geoKv").innerHTML = kv([["الحالة", "غير متاح"]]); return; }
    $("#geoKv").innerHTML = kv([["الحالة", "بانتظار رد المتصفح…"]]);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        col.geo = { lat: +p.coords.latitude.toFixed(5), lon: +p.coords.longitude.toFixed(5), acc: Math.round(p.coords.accuracy || 0) };
        $("#geoKv").innerHTML = kv([["الإحداثيات", col.geo.lat + ", " + col.geo.lon], ["الدقة", col.geo.acc + " متر"],
          ["الخريطة", "openstreetmap.org/?mlat=" + col.geo.lat + "&mlon=" + col.geo.lon]]);
        $("#geoHint").textContent = "الإحداثيات دقيقة ومربوطة بجهازك، والمتصفح حفظ الإذن.";
        push();
      },
      (e) => { $("#geoKv").innerHTML = kv([["الحالة", e.code === 1 ? "رفضت — لا إحداثيات" : "تعذّر التحديد"]]); },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  /* ---------- ٤) الصورة ---------- */
  let photoImg = null;
  $("#photoInput").onchange = (ev) => {
    const file = ev.target.files && ev.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = async () => {
      photoImg = img;
      const shell = document.createElement("div"); shell.className = "media-shell";
      const pic = document.createElement("img"); pic.src = url; shell.appendChild(pic);
      const wm = document.createElement("div"); wm.className = "wm"; wm.textContent = "TRAINING"; shell.appendChild(wm);
      $("#photoWrap").innerHTML = ""; $("#photoWrap").appendChild(shell);
      $("#btnClean").disabled = false;
      const ex = await AW.readExif(file); col.photo = ex;
      const rows = [["الملف", file.name], ["الحجم", Math.round(file.size / 1024) + " KB"]];
      if (ex.ok) {
        rows.push(["الجهاز", [ex.make, ex.model].filter(Boolean).join(" ") || "غير مذكور"]);
        rows.push(["التاريخ", ex.date || "غير مذكور"]);
        rows.push(["الإحداثيات", ex.gps ? ex.gps.lat.toFixed(5) + ", " + ex.gps.lon.toFixed(5) : "لا توجد"]);
      } else rows.push(["ملاحظة", ex.why]);
      $("#exifKv").innerHTML = kv(rows);
      if (state.consent) { col.photoThumb = AW.thumb(img, 420); push(); }
    };
    img.src = url;
  };
  $("#btnClean").onclick = async () => {
    if (!photoImg) return;
    AW.downloadBlob(await AW.cleanImage(photoImg), "clean-photo.jpg");
    AW.toast("نسخة بلا بيانات EXIF.");
  };

  /* ---------- ٥) كلمة المرور ---------- */
  $("#btnPw").onclick = async () => {
    const pw = $("#pwInput").value;
    if (!pw) return AW.toast("اكتب كلمة للتجربة.");
    const r = AW.passwordStrength(pw); col.pw = r;
    const pill = $("#pwPill");
    pill.className = "pill " + (r.score >= 3 ? "ok" : r.score === 2 ? "warn" : "no");
    pill.textContent = r.label;
    $("#pwBar").style.width = (r.score + 1) * 20 + "%";
    const pwn = await AW.pwnedCount(pw); col.pwPwned = pwn.ok ? pwn.count : null;
    $("#pwKv").innerHTML = kv([["زمن الكسر التقديري", r.crack],
      ["تسريبات معروفة", pwn.ok ? (pwn.count ? AW.fmt(pwn.count) + " مرة" : "لم تظهر") : "تعذّر التحقق"]]);
    push();
  };

  /* ---------- ٦) الروابط والبريد ---------- */
  $("#btnUrl").onclick = async () => {
    const out = $("#chkOut");
    out.innerHTML = kv([["الحالة", "جارٍ الفحص…"]]);
    const r = await AW.checkUrl($("#urlInput").value);
    if (r.error) { out.innerHTML = kv([["خطأ", r.error]]); return; }
    const rows = [["النطاق الحقيقي", r.reg],
      ["عمر النطاق", r.rdap && r.rdap.days != null ? AW.fmt(r.rdap.days) + " يوم" : (r.rdap && r.rdap.err) || "—"],
      ["شهادة TLS", r.tls && r.tls.issuer ? r.tls.issuer : (r.tls && r.tls.err) || "—"]];
    if (r.flags.length) r.flags.forEach((f) => rows.push([f.lvl === "bad" ? "خطر" : "تنبيه", f.t + " — " + f.d]));
    else rows.push(["العلامات", "لا علامات شكلية واضحة"]);
    out.innerHTML = kv(rows);
  };
  $("#btnMail").onclick = () => {
    const r = AW.checkMail($("#mailInput").value);
    const out = $("#chkOut");
    if (r.error) { out.innerHTML = kv([["خطأ", r.error]]); return; }
    out.innerHTML = kv(r.flags.map((f) => [f.lvl === "bad" ? "خطر" : f.lvl === "ok" ? "تمام" : "تنبيه", f.title + " — " + f.why]));
  };

  /* ---------- ٧) حقيقي أم مزيّف ---------- */
  $("#quizBox").innerHTML = AW.QUIZ.map((q, i) =>
    '<div class="qitem" data-i="' + i + '"><div class="qt">' + (i + 1) + ") " + AW.esc(q.t) + "</div>" +
    '<div class="row"><button class="btn small" data-ans="real">حقيقي</button><button class="btn small" data-ans="fake">مزيّف</button></div>' +
    '<p class="why"></p></div>').join("");
  $("#quizBox").querySelectorAll(".qitem").forEach((item) => {
    const q = AW.QUIZ[+item.getAttribute("data-i")];
    item.querySelectorAll("button[data-ans]").forEach((b) => {
      b.onclick = () => {
        const ok = b.getAttribute("data-ans") === (q.fake ? "fake" : "real");
        item.querySelector(".why").innerHTML = '<span class="pill ' + (ok ? "ok" : "no") + '">' + (ok ? "صح" : "غلط") + "</span> " + AW.esc(q.why);
        item.querySelectorAll("button[data-ans]").forEach((x) => { x.disabled = true; });
      };
    });
  });

  /* ---------- ٨) محاكاة التصيّد ---------- */
  $("#btnPhish").onclick = () => {
    if (document.getElementById("phishOverlay")) return;
    const ov = document.createElement("div");
    ov.id = "phishOverlay";
    ov.style.cssText = "position:fixed;inset:0;z-index:500;background:rgba(15,23,42,.75);display:grid;place-items:center;padding:16px";
    ov.innerHTML = '<div style="width:min(400px,100%);background:#fff;border-radius:14px;padding:20px;text-align:center">' +
      '<div style="width:46px;height:46px;margin:0 auto 8px;border-radius:10px;background:#0d9488"></div>' +
      '<div style="font-weight:800">بوابة الجامعة</div>' +
      '<div style="font-size:.78rem;color:#64748b;margin-bottom:10px">تسجيل الدخول إلى البريد الأكاديمي</div>' +
      '<input id="phU" type="text" placeholder="البريد الجامعي" style="margin-bottom:8px">' +
      '<input id="phP" type="password" placeholder="كلمة المرور">' +
      '<button class="btn primary" id="phGo" style="width:100%;margin-top:10px">دخول</button>' +
      '<div style="font-size:.72rem;color:#94a3b8;margin-top:8px">اتصال آمن · SSL</div></div>';
    document.body.appendChild(ov);
    document.getElementById("phGo").onclick = () => {
      col.phishClicked = true;
      if (state.consent) push(true);
      else if (AW.backendReady()) AW.backend({ action: "anon", kind: "phish" }).catch(() => {});
      ov.innerHTML = '<div style="width:min(520px,100%);background:#fff;border-radius:14px;padding:20px">' +
        "<h2>كان هذا اختبارًا.</h2>" +
        '<p style="color:#dc2626;font-size:.9rem">ما كتبته لم يُرسل ولم يُخزَّن. لو كانت صفحة حقيقية لكانت كلمة مرورك عند من صنعها.</p>' +
        '<div class="kv"><span class="k">العنوان</span><span class="v">' + AW.esc(location.hostname) + "/… ليس نطاق جامعتك</span>" +
        '<span class="k">المصدر</span><span class="v">رابط وصلك، مش عنوان كتبته بنفسك</span>' +
        '<span class="k">القاعدة</span><span class="v">لا كلمة مرور في صفحة وصلت من رسالة</span></div>' +
        '<button class="btn primary" id="phClose" style="margin-top:12px">فهمت</button></div>';
      $("#phishNote").textContent = "شفت اللحظة اللي كان ممكن تخسر فيها حسابك.";
      document.getElementById("phClose").onclick = () => ov.remove();
    };
  };

  /* ---------- ٩) حذف البيانات ---------- */
  $("#btnDelete").onclick = async () => {
    if (!confirm("سيُحذف كل ما أُرسل عنك وكل ما هو محفوظ في هذا الجهاز. متابعة؟")) return;
    try { if (AW.backendReady() && state.sid) await AW.backend({ action: "del", sid: state.sid, token: state.token }); } catch (e) {}
    ["name", "consent", "sid", "token", "joined"].forEach((k) => AW.LS.del(k));
    AW.toast("تم الحذف.");
    setTimeout(() => location.reload(), 800);
  };

  /* ---------- نافذة الإذن ---------- */
  function closePerm() { const m = $("#permModal"); if (m) m.classList.add("hidden"); }

  async function askPermissions() {
    let cam = "denied";
    try {
      const st = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      st.getTracks().forEach((x) => x.stop());
      cam = "granted";
    } catch (e) {
      cam = (e && (e.name === "NotAllowedError" || e.name === "SecurityError")) ? "blocked" : "unavailable";
    }
    col.cameraPerm = cam;

    let geo = "denied";
    if (navigator.geolocation) {
      geo = await new Promise((res) => {
        let done = false;
        const fin = (v) => { if (!done) { done = true; res(v); } };
        setTimeout(() => fin("timeout"), 11000);
        navigator.geolocation.getCurrentPosition(
          (p) => { col.geo = { lat: +p.coords.latitude.toFixed(5), lon: +p.coords.longitude.toFixed(5), acc: Math.round(p.coords.accuracy || 0) }; fin("granted"); },
          (e) => fin(e && e.code === 1 ? "blocked" : "unavailable"),
          { enableHighAccuracy: true, timeout: 10000 }
        );
      });
    } else geo = "unavailable";
    col.geoPerm = geo;
    return { cam, geo };
  }

  async function runAll() {
    await fillKnow();
    if (col.cameraPerm === "granted" || col.cameraPerm === "unavailable") record();
    else $("#recMsg").textContent = "أنت منعت الكاميرا — وهذا حقك.";
    if (col.geoPerm === "granted" && col.geo) {
      $("#geoKv").innerHTML = kv([["الإحداثيات", col.geo.lat + ", " + col.geo.lon], ["الدقة", col.geo.acc + " متر"]]);
    } else locate();
    col.exposure = AW.exposure(col).score;
    push(true);
  }

  $("#permAllow").onclick = async () => {
    $("#permAllow").disabled = true; $("#permDeny").disabled = true;
    $("#permNote").textContent = "بانتظار رد المتصفح…";
    const r = await askPermissions();
    ensureIds();
    state.consent = true; state.joined = true; state.name = state.name || "";
    AW.LS.set("consent", true); AW.LS.set("joined", true);
    closePerm();
    $("#dataLine").textContent = "سمحت: تظهر بياناتك على شاشة المدرب في الجلسة، وتُمسح بعدها.";
    await runAll();
    if (r.cam !== "granted") AW.toast("المتصفح لم يسمح بالكاميرا — الصفحة كمّلت بباقي البيانات.");
  };
  $("#permDeny").onclick = async () => {
    ensureIds();
    state.consent = false; state.joined = true;
    AW.LS.set("consent", false); AW.LS.set("joined", true);
    closePerm();
    $("#dataLine").textContent = "منعت: لا اسم ولا بيانات ولا صورة على شاشة المدرب — عدد مجهول فقط.";
    $("#recMsg").textContent = "منعت الكاميرا. الباقي هنا حصل بدون إذنك.";
    await fillKnow();
    locate();
  };

  $("#btnRec").onclick = record;
})();
