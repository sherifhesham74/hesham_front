import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "../../css/home_page/sections.css";
import api from "../../api";
import PhoneChooser from "../PhoneChooser";
import {
  ScalesIcon,
  GavelIcon,
  FileIcon,
  CreditCardIcon,
  GlobeIcon,
  UsersIcon,
  PenIcon,
  PhoneIcon,
  WhatsAppIcon,
  PinIcon,
  ChevronIcon,
  CalendarIcon,
  ArchiveIcon,
  SearchIcon,
} from "../icons";

/* ==========================================================================
   Hesham Sultan — homepage sections (About, Practice areas, Stats, Latest,
   Why choose us, Booking, FAQ, Contact).
   Styles live ONLY in src/css/home_page/sections.css (theme.css is owned
   by another task). Data comes from the public API via src/api.js.
   ========================================================================== */

const WHATSAPP_NUMBER = "201000192918";
const PHONE_DISPLAY = "01000192918";
const OFFICE_ADDRESS = "مساكن حجازي - أمام محكمة شبرا الخيمة";
const MAPS_URL =
  "https://www.google.com/maps/search/?api=1&query=%D9%85%D8%B3%D8%A7%D9%83%D9%86+%D8%AD%D8%AC%D8%A7%D8%B2%D9%8A+%D8%A3%D9%85%D8%A7%D9%85+%D9%85%D8%AD%D9%83%D9%85%D8%A9+%D8%B4%D8%A8%D8%B1%D8%A7+%D8%A7%D9%84%D8%AE%D9%8A%D9%85%D8%A9";

function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (!Number.isNaN(d.getTime())) return d.toLocaleDateString("ar-EG");
  return String(value);
}

function SectionHead({ title, subtitle }) {
  return (
    <div className="hs-section-head">
      <h2 className="hs-section-title">{title}</h2>
      {subtitle ? <p className="hs-section-subtitle">{subtitle}</p> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ About */
function About() {
  return (
    <section className="hs-section hs-about" id="about">
      <div className="container">
        <div className="hs-about-inner">
          <div className="hs-about-badge">
            <ScalesIcon size={44} />
          </div>
          <div>
            <SectionHead title="نبذة عن المحامي" />
            <p className="hs-about-text">
              الأستاذ هشام سلطان، محامٍ بالنقض، وصاحب مكتب محاماة واستشارات
              قانونية متخصص في الطعن بالنقض أمام محكمة النقض، وفي متابعة
              القضايا أمام مختلف درجات المحاكم. يهتم المكتب بدراسة كل قضية
              بعناية، وإعداد مذكرات النقض والمرافعات بما يخدم حق الموكّل
              ويحفظه.
            </p>
            <p className="hs-about-text">
              مقر المكتب في {OFFICE_ADDRESS}، ويمكنك التواصل معنا هاتفيًا أو
              عبر واتساب لحجز استشارتك.
            </p>
            <div className="hs-about-actions">
              <a className="hs-btn hs-btn-gold" href="#booking">
                احجز استشارتك
              </a>
              <PhoneChooser className="hs-btn hs-btn-outline">
                <PhoneIcon size={18} /> {PHONE_DISPLAY}
              </PhoneChooser>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------- Practice areas */
const PRACTICE_AREAS = [
  {
    icon: GavelIcon,
    title: "نقض جنائي",
    text: "الطعن بالنقض في الأحكام الجنائية، وإعداد مذكرات أسباب الطعن.",
  },
  {
    icon: FileIcon,
    title: "نقض مدني",
    text: "الطعن بالنقض في الأحكام المدنية، ومنازعات التعويض والعقود.",
  },
  {
    icon: CreditCardIcon,
    title: "نقض تجاري",
    text: "الطعن بالنقض في المنازعات التجارية والإفلاس والشركات.",
  },
  {
    icon: GlobeIcon,
    title: "نقض إداري",
    text: "الطعن بالنقض في الأحكام الإدارية وقرارات جهات الإدارة.",
  },
  {
    icon: UsersIcon,
    title: "أحوال شخصية",
    text: "قضايا الأسرة: الزواج والطلاق والحضانة والنفقات والميراث.",
  },
  {
    icon: PenIcon,
    title: "عمالي",
    text: "منازعات العمل: الفصل التعسفي والمستحقات والتعويضات.",
  },
];

function PracticeAreas() {
  return (
    <section className="hs-section" id="practice-areas">
      <div className="container">
        <SectionHead
          title="مجالات الخدمة"
          subtitle="نقدم خدماتنا القانونية في أهم مجالات التقاضي أمام محكمة النقض والمحاكم الأخرى"
        />
        <div className="hs-grid hs-grid-3">
          {PRACTICE_AREAS.map(({ icon: Icon, title, text }) => (
            <article className="hs-card" key={title}>
              <div className="hs-card-icon">
                <Icon size={28} />
              </div>
              <h3 className="hs-card-title">{title}</h3>
              <p className="hs-card-text">{text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ Stats */
function Stats() {
  const [counts, setCounts] = useState({ memos: null, judgments: null, principles: null });

  useEffect(() => {
    let alive = true;
    Promise.allSettled([
      api.get("/memos"),
      api.get("/judgments"),
      api.get("/accessories"),
    ]).then(([memos, judgments, principles]) => {
      if (!alive) return;
      const len = (r) => (r.status === "fulfilled" && Array.isArray(r.value.data) ? r.value.data.length : 0);
      setCounts({ memos: len(memos), judgments: len(judgments), principles: len(principles) });
    });
    return () => {
      alive = false;
    };
  }, []);

  const show = (v) => (v === null ? "…" : String(v));
  return (
    <section className="hs-section hs-stats" id="stats">
      <div className="container">
        <div className="hs-stats-grid">
          <div className="hs-stat">
            <span className="hs-stat-value">{show(counts.memos)}</span>
            <span className="hs-stat-label">مذكرة منشورة</span>
          </div>
          <div className="hs-stat">
            <span className="hs-stat-value">{show(counts.judgments)}</span>
            <span className="hs-stat-label">حكم نقض</span>
          </div>
          <div className="hs-stat">
            <span className="hs-stat-value">{show(counts.principles)}</span>
            <span className="hs-stat-label">مبدأ وحكم منشور</span>
          </div>
          <div className="hs-stat">
            {/* مواليد 1964 — تخرّج في الحقوق نحو 1986 (22 سنة) ويمارس
                المحاماة منذ ذلك الحين، أي نحو 40 سنة خبرة حتى 2026. */}
            <span className="hs-stat-value">+40</span>
            <span className="hs-stat-label">سنة خبرة</span>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------- Latest */
function Latest() {
  const [items, setItems] = useState(null);

  useEffect(() => {
    let alive = true;
    Promise.allSettled([api.get("/judgments"), api.get("/accessories")]).then(
      ([judgments, principles]) => {
        if (!alive) return;
        const list = [];
        if (judgments.status === "fulfilled" && Array.isArray(judgments.value.data)) {
          judgments.value.data.forEach((it) =>
            list.push({ ...it, kind: "حكم نقض", to: null })
          );
        }
        if (principles.status === "fulfilled" && Array.isArray(principles.value.data)) {
          principles.value.data.forEach((it) =>
            list.push({ ...it, kind: "مبدأ", to: `/principle/${it._id}` })
          );
        }
        list.sort((a, b) => new Date(b.price || 0) - new Date(a.price || 0));
        setItems(list.slice(0, 4));
      }
    );
    return () => {
      alive = false;
    };
  }, []);

  return (
    <section className="hs-section" id="latest">
      <div className="container">
        <SectionHead
          title="آخر أحكام ومبادئ النقض"
          subtitle="أحدث ما تم نشره من أحكام ومبادئ محكمة النقض على الموقع"
        />
        {items === null ? (
          <p className="hs-empty">جارٍ تحميل أحدث الأحكام…</p>
        ) : items.length === 0 ? (
          <p className="hs-empty">لا توجد أحكام أو مبادئ منشورة بعد — تابعنا قريبًا.</p>
        ) : (
          <div className="hs-grid hs-grid-2">
            {items.map((it) => (
              <article className="hs-card hs-latest-card" key={it._id}>
                <span className="hs-badge">{it.kind}</span>
                <h3 className="hs-card-title">
                  {it.to ? (
                    <Link className="hs-card-link" to={it.to}>
                      {it.color || it.name || "بدون عنوان"}
                    </Link>
                  ) : (
                    it.color || it.name || "بدون عنوان"
                  )}
                </h3>
                <p className="hs-card-meta">
                  <CalendarIcon size={16} /> {formatDate(it.price)}
                </p>
              </article>
            ))}
          </div>
        )}
        <div className="hs-center">
          <Link className="hs-btn hs-btn-navy" to="/principles-judgments">
            عرض المزيد من المبادئ والأحكام
          </Link>
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------------------------- Why choose us */
/* بديل قسم آراء الموكلين: لا توجد آراء حقيقية بعد، فبدلًا من اختلاق
   اقتباسات منسوبة لموكّلين، هذا القسم يعرض مزايا المكتب الحقيقية. */
const WHY_CHOOSE_US = [
  {
    icon: GavelIcon,
    title: "خبرة تتجاوز 40 عامًا",
    text: "خبرة طويلة في الطعن بالنقض أمام محكمة النقض، وفي متابعة القضايا أمام مختلف درجات المحاكم.",
  },
  {
    icon: SearchIcon,
    title: "دراسة متأنية لكل قضية",
    text: "ندرس كل قضية بعناية قبل رفع الطعن، ونعدّ مذكرات النقض بما يخدم حق الموكّل ويحفظه.",
  },
  {
    icon: ArchiveIcon,
    title: "سرية تامة",
    text: "بياناتك ومستنداتك محفوظة بسرية كاملة، ولا تُستخدم إلا لخدمة قضيتك.",
  },
  {
    icon: PhoneIcon,
    title: "متابعة وتواصل مستمر",
    text: "نبقيك على اطلاع بكل جديد في قضيتك، ونجيب على استفساراتك في أقرب فرصة.",
  },
];

function WhyChooseUs() {
  return (
    <section className="hs-section hs-why" id="why-us">
      <div className="container">
        <SectionHead title="لماذا تختار مكتبنا" subtitle="أربعة أسباب تجعل موكّلينا يثقون بنا" />
        <div className="hs-grid hs-grid-2">
          {WHY_CHOOSE_US.map((item) => (
            <div className="hs-card hs-why-card" key={item.title}>
              <div className="hs-card-icon">
                <item.icon size={28} />
              </div>
              <h3 className="hs-card-title">{item.title}</h3>
              <p className="hs-card-text">{item.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------- Booking */
const CASE_TYPES = [
  "نقض جنائي",
  "نقض مدني",
  "نقض تجاري",
  "نقض إداري",
  "أحوال شخصية",
  "عمالي",
  "أخرى",
];

function Booking() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [caseType, setCaseType] = useState(CASE_TYPES[0]);
  const [details, setDetails] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      setError("من فضلك أدخل الاسم ورقم الهاتف أولًا.");
      return;
    }
    setError("");
    const lines = [
      "السلام عليكم، أريد حجز استشارة.",
      `الاسم: ${name.trim()}`,
      `رقم الهاتف: ${phone.trim()}`,
      `نوع القضية: ${caseType}`,
      details.trim() ? `تفاصيل مختصرة: ${details.trim()}` : "",
    ].filter(Boolean);
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join("\n"))}`;
    window.open(url, "_blank", "noopener");
  };

  return (
    <section className="hs-section hs-booking" id="booking">
      <div className="container">
        <SectionHead
          title="احجز استشارتك"
          subtitle="املأ النموذج وسيتم تحويلك إلى واتساب لإرسال طلب الحجز مباشرة"
        />
        <form className="hs-form" onSubmit={handleSubmit}>
          <div className="hs-form-row">
            <label className="hs-field">
              <span className="hs-field-label">الاسم *</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="اسمك الكامل"
                autoComplete="name"
              />
            </label>
            <label className="hs-field">
              <span className="hs-field-label">رقم الهاتف *</span>
              <input
                type="tel"
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01xxxxxxxxx"
                autoComplete="tel"
              />
            </label>
          </div>
          <label className="hs-field">
            <span className="hs-field-label">نوع القضية</span>
            <select value={caseType} onChange={(e) => setCaseType(e.target.value)}>
              {CASE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <label className="hs-field">
            <span className="hs-field-label">تفاصيل مختصرة</span>
            <textarea
              rows={4}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="اكتب ملخصًا قصيرًا عن موضوع قضيتك (اختياري)"
            />
          </label>
          {error ? <p className="hs-form-error" role="alert">{error}</p> : null}
          <button type="submit" className="hs-btn hs-btn-whatsapp">
            <WhatsAppIcon size={20} /> إرسال الحجز عبر واتساب
          </button>
        </form>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------------- FAQ */
const FAQ_ITEMS = [
  {
    q: "ما الفرق بين النقض والاستئناف؟",
    a: "الاستئناف هو إعادة نظر القضية أمام محكمة أعلى درجة، أما النقض فهو طعن أمام محكمة النقض يقتصر في الغالب على مخالفة القانون أو الخطأ في تطبيقه أو تأويله، أو بطلان الحكم أو بطلان في الإجراءات أثّر فيه، ولا يعيد بحث وقائع القضية من جديد.",
  },
  {
    q: "كم تستغرق قضية النقض؟",
    a: "لا توجد مدة ثابتة؛ فالمدة تختلف حسب نوع القضية وازدحام جدول محكمة النقض واكتمال الأوراق. وبشكل عام، تحتاج قضايا النقض إلى متابعة مستمرة، ويقوم المكتب بإبلاغ الموكّل بكل جديد في قضيته أولًا بأول.",
  },
  {
    q: "ما الأوراق المطلوبة لرفع الطعن بالنقض؟",
    a: "بشكل عام يلزم صورة رسمية من الحكم المطعون فيه، ومحاضر الجلسات، والمستندات المؤيدة لأسباب الطعن، إضافة إلى توكيل خاص بالطعن بالنقض. ويحدد المكتب الأوراق المطلوبة بدقة بعد الاطلاع على الحكم.",
  },
  {
    q: "هل يمكن الطعن بالنقض في أي حكم؟",
    a: "لا؛ فالطعن بالنقض له شروط ومواعيد محددة في القانون، منها ميعاد الطعن الذي يجب الالتزام به، وأن يكون الحكم قابلًا للطعن بالنقض أصلًا. لذلك من المهم عرض الحكم على محامٍ متخصص في أقرب وقت قبل فوات الميعاد.",
  },
  {
    q: "كيف أتابع سير قضيتي؟",
    a: "يمكنك متابعة قضيتك بالتواصل مع المكتب هاتفيًا أو عبر واتساب، وسيتم إبلاغك بمواعيد الجلسات وأي مستجدات، كما يمكنك الاستعلام عن حالة قضيتك من خلال الموقع عند نشر أي تحديثات.",
  },
  {
    q: "هل يلزم حضور الموكّل جلسات محكمة النقض؟",
    a: "في الغالب لا يلزم حضور الموكّل شخصيًا؛ فالمرافعة أمام محكمة النقض تتم بالمذكرات المكتوبة، ويتولى المحامي الحضور والمرافعة نيابة عن الموكّل.",
  },
];

function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <section className="hs-section" id="faq">
      <div className="container">
        <SectionHead
          title="أسئلة شائعة"
          subtitle="إجابات مختصرة عن أكثر الأسئلة التي تصلنا حول الطعن بالنقض"
        />
        <div className="hs-faq">
          {FAQ_ITEMS.map((item, i) => (
            <div className={`hs-faq-item${open === i ? " is-open" : ""}`} key={item.q}>
              <button
                type="button"
                className="hs-faq-q"
                aria-expanded={open === i}
                onClick={() => setOpen(open === i ? -1 : i)}
              >
                <span>{item.q}</span>
                <ChevronIcon size={20} className="hs-faq-chevron" />
              </button>
              {open === i ? <p className="hs-faq-a">{item.a}</p> : null}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------- Contact */
function Contact() {
  return (
    <section className="hs-section hs-contact" id="contact">
      <div className="container">
        <SectionHead title="تواصل معنا" subtitle="مكتبنا في انتظارك — اتصل بنا لتحديد موعد" />
        <div className="hs-grid hs-grid-3">
          <div className="hs-card hs-contact-card">
            <div className="hs-card-icon">
              <PinIcon size={28} />
            </div>
            <h3 className="hs-card-title">العنوان</h3>
            <p className="hs-card-text">{OFFICE_ADDRESS}</p>
            <a className="hs-link" href={MAPS_URL} target="_blank" rel="noreferrer">
              عرض الموقع على الخريطة
            </a>
          </div>
          <div className="hs-card hs-contact-card">
            <div className="hs-card-icon">
              <PhoneIcon size={28} />
            </div>
            <h3 className="hs-card-title">الهاتف</h3>
            <p className="hs-card-text" dir="ltr">{PHONE_DISPLAY}</p>
            <PhoneChooser className="hs-link">اتصل بنا الآن</PhoneChooser>
          </div>
          <div className="hs-card hs-contact-card">
            <div className="hs-card-icon">
              <WhatsAppIcon size={28} />
            </div>
            <h3 className="hs-card-title">واتساب</h3>
            <p className="hs-card-text">راسلنا في أي وقت وسنرد عليك في أقرب فرصة.</p>
            <a
              className="hs-link"
              href={`https://wa.me/${WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noreferrer"
            >
              مراسلة واتساب
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------- All sections */
export default function HomeSections() {
  return (
    <>
      <About />
      <PracticeAreas />
      <Stats />
      <Latest />
      <WhyChooseUs />
      <Booking />
      <Faq />
      <Contact />
    </>
  );
}
