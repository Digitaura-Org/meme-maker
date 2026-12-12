/**
 * Text of the about, privacy, terms, contact and takedown pages.
 *
 * Keep the privacy policy in step with what the site really records:
 * backend/src/activity (visitor log), backend/src/routes/reports.ts (reports)
 * and src/lib/activity.ts (what the browser sends).
 * These pages are a plain-language starting point, not legal advice: have them
 * checked before running ads or taking traffic from the EU.
 */
import type { Lang } from "@/i18n/translations";

export type LegalKey = "about" | "privacy" | "terms" | "contact" | "dmca";

export interface LegalSection {
  heading?: string;
  paragraphs: string[];
}

export const LEGAL_UPDATED = "2026-12-12";

type LegalCopy = Record<LegalKey, LegalSection[]>;

const en: LegalCopy = {
  about: [
    {
      paragraphs: [
        "Meme Maker is a free site for finding, captioning and sharing memes, with a meme generator and a WhatsApp sticker maker that run in your browser.",
        "There are no accounts and no watermarks. The meme library is chosen and uploaded by the people who run the site.",
      ],
    },
    {
      heading: "Who runs it",
      paragraphs: [
        "Meme Maker is run by a small independent team. Questions, ideas and complaints are welcome: see the contact page.",
      ],
    },
    {
      heading: "Memes and copyright",
      paragraphs: [
        "Many memes are built on film stills, photos and drawings that belong to someone else. If a meme here uses your work and you want it removed, use the takedown page and we will act on it.",
      ],
    },
  ],
  privacy: [
    {
      paragraphs: [
        "This policy explains what Meme Maker records when you use it, why, and what you can do about it.",
      ],
    },
    {
      heading: "Your photos",
      paragraphs: [
        "The meme generator and the sticker maker work entirely inside your browser. Photos you open in them are not uploaded to us, and we can't see them.",
      ],
    },
    {
      heading: "The visit log",
      paragraphs: [
        "To understand how the site is used, we keep a log of visits. Each entry holds your IP address, the approximate city and country it points to, your browser, operating system and device type, the site you came from, the page you were on, and what you did: opening a page, searching (including the words you searched for), liking, downloading or sharing a meme, picking a template, or switching language.",
        "The city is worked out on our own server from a local database; your address is not sent to any other company for this.",
        "A random ID stored in your browser links your visits together. It is not tied to your name or any account.",
        "Entries are deleted automatically after 90 days.",
      ],
    },
    {
      heading: "Likes and downloads",
      paragraphs: [
        "When you like or download a meme, we store that random ID next to the meme so each person is counted once.",
      ],
    },
    {
      heading: "Reports",
      paragraphs: [
        "If you send a report, we keep what you wrote, the email address you gave (if any) and your IP address, so we can deal with it and stop abuse of the form.",
      ],
    },
    {
      heading: "Your browser's storage",
      paragraphs: [
        "We save a few small values in your browser: the random ID, your language, your choice about the visit log, and which memes you liked. We don't use advertising or tracking cookies, and no third-party analytics run on the site.",
      ],
    },
    {
      heading: "Your choices",
      paragraphs: [
        "You can stop the visit log at any time with the button on this page. You can also ask us to delete what we hold about you, or to show it to you: write to us from the contact page and tell us your random ID, shown below.",
      ],
    },
    {
      heading: "Changes",
      paragraphs: ["If we change what we record, we will update this page and its date first."],
    },
  ],
  terms: [
    {
      paragraphs: ["By using Meme Maker you agree to these terms. If you don't agree, please don't use the site."],
    },
    {
      heading: "Using the tools",
      paragraphs: [
        "The meme generator and sticker maker are free for personal use. What you make with them is yours, but you are responsible for having the right to use the pictures you put into them.",
        "Don't use the site to make or share content that is illegal, harasses someone, shows someone without their consent, or spreads hate.",
      ],
    },
    {
      heading: "The meme library",
      paragraphs: [
        "Memes on the site are shared for fun and commentary. Rights in the underlying pictures stay with their owners. If you own something shown here and want it removed, use the takedown page.",
      ],
    },
    {
      heading: "No guarantees",
      paragraphs: [
        "The site is provided as it is. We may change or remove features or content at any time, and we are not liable for how you use what you download or make here.",
      ],
    },
    {
      heading: "Abuse",
      paragraphs: ["We may block addresses that abuse the site, for example by flooding it with requests or reports."],
    },
  ],
  contact: [
    {
      paragraphs: [
        "For questions, ideas, privacy requests or anything else, write to us by email.",
        "To report a meme, use the Report button on its page, or the takedown page for copyright.",
      ],
    },
  ],
  dmca: [
    {
      paragraphs: [
        "If a meme on this site uses your work without permission, shows you without your consent, or breaks our rules, tell us and we will review it, usually within a few days.",
      ],
    },
    {
      heading: "What to include",
      paragraphs: [
        "The link to the meme (or use the Report button on its page), the work that is yours, and an email address so we can reply. For copyright, confirm that you own the work or act for the owner.",
      ],
    },
    {
      heading: "What happens next",
      paragraphs: [
        "If the request is valid, we take the meme down. If we are unsure, we may ask you for more information first.",
      ],
    },
  ],
};

const ar: LegalCopy = {
  about: [
    {
      paragraphs: [
        "صانع الميمز موقع مجاني للعثور على الميمز وكتابة التعليقات عليها ومشاركتها، مع مولّد ميمز وصانع ستيكرات واتساب يعملان داخل متصفحك.",
        "لا توجد حسابات ولا علامات مائية. يختار القائمون على الموقع مكتبة الميمز ويرفعونها.",
      ],
    },
    {
      heading: "من يدير الموقع",
      paragraphs: ["يدير صانع الميمز فريق صغير مستقل. نرحب بأسئلتك وأفكارك وشكاواك: راجع صفحة التواصل."],
    },
    {
      heading: "الميمز وحقوق النشر",
      paragraphs: [
        "كثير من الميمز مبني على لقطات أفلام وصور ورسومات يملكها آخرون. إذا كان ميم هنا يستخدم عملك وتريد إزالته، فاستخدم صفحة طلبات الإزالة وسنتصرف بناءً عليها.",
      ],
    },
  ],
  privacy: [
    { paragraphs: ["توضح هذه السياسة ما يسجّله صانع الميمز عند استخدامك له، ولماذا، وما يمكنك فعله حيال ذلك."] },
    {
      heading: "صورك",
      paragraphs: [
        "يعمل مولّد الميمز وصانع الملصقات بالكامل داخل متصفحك. الصور التي تفتحها فيهما لا تُرفع إلينا، ولا يمكننا رؤيتها.",
      ],
    },
    {
      heading: "سجل الزيارات",
      paragraphs: [
        "لنفهم كيف يُستخدم الموقع، نحتفظ بسجل للزيارات. يتضمن كل سجل عنوان IP الخاص بك، والمدينة والدولة التقريبيتين، والمتصفح ونظام التشغيل ونوع الجهاز، والموقع الذي جئت منه، والصفحة التي كنت عليها، وما فعلته: فتح صفحة، أو البحث (بما في ذلك الكلمات التي بحثت عنها)، أو الإعجاب بميم أو تنزيله أو مشاركته، أو اختيار قالب، أو تغيير اللغة.",
        "تُحدَّد المدينة على خادمنا من قاعدة بيانات محلية، ولا يُرسل عنوانك إلى أي شركة أخرى لهذا الغرض.",
        "يربط معرّف عشوائي محفوظ في متصفحك بين زياراتك. لا يرتبط هذا المعرّف باسمك أو بأي حساب.",
        "تُحذف السجلات تلقائيًا بعد 90 يومًا.",
      ],
    },
    {
      heading: "الإعجابات والتنزيلات",
      paragraphs: ["عندما تعجب بميم أو تنزّله، نحفظ المعرّف العشوائي بجانب الميم حتى يُحسب كل شخص مرة واحدة."],
    },
    {
      heading: "البلاغات",
      paragraphs: [
        "إذا أرسلت بلاغًا، نحتفظ بما كتبته وبالبريد الإلكتروني الذي قدمته (إن وُجد) وبعنوان IP، لنتمكن من معالجته ومنع إساءة استخدام النموذج.",
      ],
    },
    {
      heading: "تخزين المتصفح",
      paragraphs: [
        "نحفظ بعض القيم الصغيرة في متصفحك: المعرّف العشوائي، ولغتك، واختيارك بشأن سجل الزيارات، والميمز التي أعجبتك. لا نستخدم ملفات تعريف ارتباط إعلانية أو للتتبع، ولا تعمل أي أدوات تحليل تابعة لجهات خارجية على الموقع.",
      ],
    },
    {
      heading: "خياراتك",
      paragraphs: [
        "يمكنك إيقاف سجل الزيارات في أي وقت بالزر الموجود في هذه الصفحة. ويمكنك أيضًا أن تطلب منا حذف ما نحتفظ به عنك أو عرضه عليك: راسلنا من صفحة التواصل واذكر معرّفك العشوائي الظاهر أدناه.",
      ],
    },
    { heading: "التغييرات", paragraphs: ["إذا غيّرنا ما نسجّله، فسنحدّث هذه الصفحة وتاريخها أولًا."] },
  ],
  terms: [
    { paragraphs: ["باستخدامك صانع الميمز فإنك توافق على هذه الشروط. إذا لم توافق عليها، فيُرجى عدم استخدام الموقع."] },
    {
      heading: "استخدام الأدوات",
      paragraphs: [
        "مولّد الميمز وصانع الملصقات مجانيان للاستخدام الشخصي. ما تصنعه بهما ملكك، لكنك مسؤول عن امتلاك حق استخدام الصور التي تضعها فيهما.",
        "لا تستخدم الموقع لصنع أو مشاركة محتوى غير قانوني، أو يضايق شخصًا، أو يُظهر شخصًا دون موافقته، أو ينشر الكراهية.",
      ],
    },
    {
      heading: "مكتبة الميمز",
      paragraphs: [
        "تُنشر الميمز على الموقع للترفيه والتعليق. تبقى حقوق الصور الأصلية لأصحابها. إذا كنت تملك شيئًا معروضًا هنا وتريد إزالته، فاستخدم صفحة طلبات الإزالة.",
      ],
    },
    {
      heading: "دون ضمانات",
      paragraphs: [
        "يُقدَّم الموقع كما هو. قد نغيّر الميزات أو المحتوى أو نزيلها في أي وقت، ولسنا مسؤولين عن طريقة استخدامك لما تنزّله أو تصنعه هنا.",
      ],
    },
    { heading: "إساءة الاستخدام", paragraphs: ["قد نحظر العناوين التي تسيء استخدام الموقع، مثل إغراقه بالطلبات أو البلاغات."] },
  ],
  contact: [
    {
      paragraphs: [
        "للأسئلة أو الأفكار أو طلبات الخصوصية أو أي شيء آخر، راسلنا عبر البريد الإلكتروني.",
        "للإبلاغ عن ميم، استخدم زر «إبلاغ» في صفحته، أو صفحة طلبات الإزالة لحقوق النشر.",
      ],
    },
  ],
  dmca: [
    {
      paragraphs: [
        "إذا كان ميم على هذا الموقع يستخدم عملك دون إذن، أو يُظهرك دون موافقتك، أو يخالف قواعدنا، فأخبرنا وسنراجعه، عادةً خلال أيام قليلة.",
      ],
    },
    {
      heading: "ما الذي تذكره",
      paragraphs: [
        "رابط الميم (أو استخدم زر «إبلاغ» في صفحته)، والعمل الذي تملكه، وبريدًا إلكترونيًا لنرد عليك. في حالة حقوق النشر، أكّد أنك تملك العمل أو تتصرف نيابة عن مالكه.",
      ],
    },
    {
      heading: "ماذا يحدث بعد ذلك",
      paragraphs: ["إذا كان الطلب صحيحًا، نزيل الميم. وإذا لم نكن متأكدين، فقد نطلب منك معلومات إضافية أولًا."],
    },
  ],
};

const es: LegalCopy = {
  about: [
    {
      paragraphs: [
        "Meme Maker es un sitio gratuito para encontrar, rotular y compartir memes, con un generador de memes y un creador de stickers de WhatsApp que funcionan en tu navegador.",
        "No hay cuentas ni marcas de agua. La biblioteca de memes la eligen y suben las personas que gestionan el sitio.",
      ],
    },
    {
      heading: "Quién lo gestiona",
      paragraphs: ["Meme Maker lo gestiona un pequeño equipo independiente. Preguntas, ideas y quejas son bienvenidas: consulta la página de contacto."],
    },
    {
      heading: "Memes y derechos de autor",
      paragraphs: [
        "Muchos memes se basan en fotogramas, fotos y dibujos de otras personas. Si un meme de aquí usa tu obra y quieres que se retire, usa la página de retiradas y actuaremos.",
      ],
    },
  ],
  privacy: [
    { paragraphs: ["Esta política explica qué registra Meme Maker cuando lo usas, por qué y qué puedes hacer al respecto."] },
    {
      heading: "Tus fotos",
      paragraphs: [
        "El generador de memes y el creador de stickers funcionan por completo en tu navegador. Las fotos que abres en ellos no se nos envían y no podemos verlas.",
      ],
    },
    {
      heading: "El registro de visitas",
      paragraphs: [
        "Para entender cómo se usa el sitio, guardamos un registro de visitas. Cada entrada incluye tu dirección IP, la ciudad y el país aproximados que indica, tu navegador, sistema operativo y tipo de dispositivo, el sitio desde el que llegaste, la página en la que estabas y lo que hiciste: abrir una página, buscar (incluidas las palabras buscadas), dar «me gusta», descargar o compartir un meme, elegir una plantilla o cambiar de idioma.",
        "La ciudad se calcula en nuestro propio servidor con una base de datos local; tu dirección no se envía a ninguna otra empresa para ello.",
        "Un identificador aleatorio guardado en tu navegador relaciona tus visitas. No está vinculado a tu nombre ni a ninguna cuenta.",
        "Las entradas se eliminan automáticamente a los 90 días.",
      ],
    },
    {
      heading: "«Me gusta» y descargas",
      paragraphs: ["Cuando das «me gusta» o descargas un meme, guardamos ese identificador junto al meme para contar a cada persona una sola vez."],
    },
    {
      heading: "Denuncias",
      paragraphs: [
        "Si envías una denuncia, guardamos lo que escribiste, el correo que indicaste (si lo hay) y tu dirección IP, para tramitarla y evitar abusos del formulario.",
      ],
    },
    {
      heading: "El almacenamiento de tu navegador",
      paragraphs: [
        "Guardamos unos pocos valores en tu navegador: el identificador aleatorio, tu idioma, tu elección sobre el registro de visitas y los memes que te gustaron. No usamos cookies publicitarias ni de seguimiento, y no hay analítica de terceros en el sitio.",
      ],
    },
    {
      heading: "Tus opciones",
      paragraphs: [
        "Puedes detener el registro de visitas en cualquier momento con el botón de esta página. También puedes pedirnos que borremos o te mostremos lo que tenemos sobre ti: escríbenos desde la página de contacto indicando tu identificador aleatorio, que aparece abajo.",
      ],
    },
    { heading: "Cambios", paragraphs: ["Si cambiamos lo que registramos, actualizaremos antes esta página y su fecha."] },
  ],
  terms: [
    { paragraphs: ["Al usar Meme Maker aceptas estas condiciones. Si no estás de acuerdo, no uses el sitio."] },
    {
      heading: "Uso de las herramientas",
      paragraphs: [
        "El generador de memes y el creador de stickers son gratuitos para uso personal. Lo que creas es tuyo, pero eres responsable de tener derecho a usar las imágenes que pones en ellos.",
        "No uses el sitio para crear o compartir contenido ilegal, que acose a alguien, que muestre a alguien sin su consentimiento o que difunda odio.",
      ],
    },
    {
      heading: "La biblioteca de memes",
      paragraphs: [
        "Los memes del sitio se comparten como humor y comentario. Los derechos de las imágenes originales siguen siendo de sus dueños. Si algo de lo que se muestra es tuyo y quieres retirarlo, usa la página de retiradas.",
      ],
    },
    {
      heading: "Sin garantías",
      paragraphs: [
        "El sitio se ofrece tal cual. Podemos cambiar o retirar funciones o contenido en cualquier momento, y no somos responsables del uso que hagas de lo que descargues o crees aquí.",
      ],
    },
    { heading: "Abusos", paragraphs: ["Podemos bloquear direcciones que abusen del sitio, por ejemplo saturándolo de peticiones o denuncias."] },
  ],
  contact: [
    {
      paragraphs: [
        "Para preguntas, ideas, solicitudes de privacidad o cualquier otra cosa, escríbenos por correo.",
        "Para denunciar un meme, usa el botón Denunciar de su página, o la página de retiradas si es por derechos de autor.",
      ],
    },
  ],
  dmca: [
    {
      paragraphs: [
        "Si un meme de este sitio usa tu obra sin permiso, te muestra sin tu consentimiento o incumple nuestras normas, avísanos y lo revisaremos, normalmente en pocos días.",
      ],
    },
    {
      heading: "Qué incluir",
      paragraphs: [
        "El enlace al meme (o usa el botón Denunciar de su página), la obra que es tuya y un correo para responderte. Si es por derechos de autor, confirma que eres el titular o actúas en su nombre.",
      ],
    },
    {
      heading: "Qué pasa después",
      paragraphs: ["Si la solicitud es válida, retiramos el meme. Si tenemos dudas, puede que antes te pidamos más información."],
    },
  ],
};

const fr: LegalCopy = {
  about: [
    {
      paragraphs: [
        "Meme Maker est un site gratuit pour trouver, légender et partager des mèmes, avec un générateur de mèmes et un créateur de stickers WhatsApp qui fonctionnent dans votre navigateur.",
        "Pas de compte, pas de filigrane. La bibliothèque de mèmes est choisie et publiée par l'équipe du site.",
      ],
    },
    {
      heading: "Qui gère le site",
      paragraphs: ["Meme Maker est géré par une petite équipe indépendante. Questions, idées et réclamations sont les bienvenues : voir la page de contact."],
    },
    {
      heading: "Mèmes et droits d'auteur",
      paragraphs: [
        "Beaucoup de mèmes reposent sur des images de films, des photos et des dessins appartenant à d'autres. Si un mème d'ici utilise votre œuvre et que vous voulez le retirer, utilisez la page de retrait et nous agirons.",
      ],
    },
  ],
  privacy: [
    { paragraphs: ["Cette politique explique ce que Meme Maker enregistre quand vous l'utilisez, pourquoi, et ce que vous pouvez y faire."] },
    {
      heading: "Vos photos",
      paragraphs: [
        "Le générateur de mèmes et le créateur de stickers fonctionnent entièrement dans votre navigateur. Les photos que vous y ouvrez ne nous sont pas envoyées et nous ne pouvons pas les voir.",
      ],
    },
    {
      heading: "Le journal des visites",
      paragraphs: [
        "Pour comprendre l'usage du site, nous tenons un journal des visites. Chaque entrée contient votre adresse IP, la ville et le pays approximatifs qu'elle indique, votre navigateur, système et type d'appareil, le site d'où vous venez, la page consultée et ce que vous avez fait : ouvrir une page, chercher (y compris les mots recherchés), aimer, télécharger ou partager un mème, choisir un modèle ou changer de langue.",
        "La ville est déterminée sur notre propre serveur à partir d'une base locale ; votre adresse n'est transmise à aucune autre entreprise pour cela.",
        "Un identifiant aléatoire conservé dans votre navigateur relie vos visites. Il n'est lié ni à votre nom ni à un compte.",
        "Les entrées sont supprimées automatiquement après 90 jours.",
      ],
    },
    {
      heading: "« J'aime » et téléchargements",
      paragraphs: ["Quand vous aimez ou téléchargez un mème, nous enregistrons cet identifiant à côté du mème pour compter chaque personne une seule fois."],
    },
    {
      heading: "Signalements",
      paragraphs: [
        "Si vous envoyez un signalement, nous conservons votre message, l'e-mail indiqué (le cas échéant) et votre adresse IP, pour le traiter et éviter les abus du formulaire.",
      ],
    },
    {
      heading: "Le stockage du navigateur",
      paragraphs: [
        "Nous enregistrons quelques petites valeurs dans votre navigateur : l'identifiant aléatoire, votre langue, votre choix concernant le journal et les mèmes que vous avez aimés. Nous n'utilisons ni cookies publicitaires ni cookies de suivi, et aucun outil d'analyse tiers ne tourne sur le site.",
      ],
    },
    {
      heading: "Vos choix",
      paragraphs: [
        "Vous pouvez arrêter le journal des visites à tout moment avec le bouton de cette page. Vous pouvez aussi nous demander de supprimer ou de vous montrer ce que nous détenons sur vous : écrivez-nous depuis la page de contact en indiquant votre identifiant aléatoire, affiché ci-dessous.",
      ],
    },
    { heading: "Modifications", paragraphs: ["Si nous changeons ce que nous enregistrons, nous mettrons d'abord à jour cette page et sa date."] },
  ],
  terms: [
    { paragraphs: ["En utilisant Meme Maker, vous acceptez ces conditions. Si vous ne les acceptez pas, n'utilisez pas le site."] },
    {
      heading: "Utilisation des outils",
      paragraphs: [
        "Le générateur de mèmes et le créateur de stickers sont gratuits pour un usage personnel. Ce que vous créez vous appartient, mais vous devez avoir le droit d'utiliser les images que vous y mettez.",
        "N'utilisez pas le site pour créer ou partager un contenu illégal, harcelant, montrant quelqu'un sans son accord, ou haineux.",
      ],
    },
    {
      heading: "La bibliothèque de mèmes",
      paragraphs: [
        "Les mèmes du site sont partagés pour l'humour et le commentaire. Les droits sur les images d'origine restent à leurs titulaires. Si vous possédez un contenu affiché ici et souhaitez son retrait, utilisez la page de retrait.",
      ],
    },
    {
      heading: "Sans garantie",
      paragraphs: [
        "Le site est fourni tel quel. Nous pouvons modifier ou retirer des fonctions ou des contenus à tout moment, et nous ne sommes pas responsables de l'usage que vous faites de ce que vous téléchargez ou créez ici.",
      ],
    },
    { heading: "Abus", paragraphs: ["Nous pouvons bloquer les adresses qui abusent du site, par exemple en l'inondant de requêtes ou de signalements."] },
  ],
  contact: [
    {
      paragraphs: [
        "Pour une question, une idée, une demande liée à vos données ou autre chose, écrivez-nous par e-mail.",
        "Pour signaler un mème, utilisez le bouton Signaler sur sa page, ou la page de retrait pour les droits d'auteur.",
      ],
    },
  ],
  dmca: [
    {
      paragraphs: [
        "Si un mème de ce site utilise votre œuvre sans autorisation, vous montre sans votre accord ou enfreint nos règles, prévenez-nous et nous l'examinerons, en général sous quelques jours.",
      ],
    },
    {
      heading: "Quoi indiquer",
      paragraphs: [
        "Le lien du mème (ou utilisez le bouton Signaler sur sa page), l'œuvre qui vous appartient et un e-mail pour vous répondre. Pour un droit d'auteur, confirmez que vous êtes titulaire ou agissez pour lui.",
      ],
    },
    {
      heading: "Et ensuite",
      paragraphs: ["Si la demande est fondée, nous retirons le mème. En cas de doute, nous pourrons d'abord vous demander des précisions."],
    },
  ],
};

export const legalCopy: Record<Lang, LegalCopy> = { en, ar, es, fr };

/** Set VITE_CONTACT_EMAIL in .env.production to show an email address on /contact and /dmca. */
export const CONTACT_EMAIL: string | undefined = import.meta.env.VITE_CONTACT_EMAIL || undefined;
