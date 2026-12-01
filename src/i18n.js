// Interface copy only. The generated README is always English — see readme/panel.js.

export const T = {
  en: {
    htmlLang: 'en',
    title: 'greenbar — ASCII README from a GitHub avatar',
    form: 'form 1047 · continuous feed',
    lede:
      'Type a GitHub username. greenbar redraws the avatar in ASCII, picking every character for ' +
      'its shape so the lines of the face survive, sets your profile details beside it, and hands ' +
      'you a <span class="text-paper">README</span> to drop into your profile. It all happens in this ' +
      'tab — nothing is uploaded and none of your repos are touched.',
    print: 'Print',
    settings: 'Settings',

    output: 'Output',
    oSvg: 'SVG image',
    oText: 'Plain text',
    hSvg: 'Sharpest result: our own font, tight lines, colour, and a version for each GitHub theme. You commit two SVG files next to the README.',
    hText: 'Everything inside one Markdown code block — nothing to upload, but GitHub’s font and line height cap the detail.',

    layout: 'Layout',
    lSide: 'Side',
    lStack: 'Stacked',
    lAscii: 'Portrait',
    hSide: 'Portrait on the left, your details on the right.',
    hStack: 'Portrait on top, your details underneath it.',
    hAscii: 'Just the portrait — no details, no links.',
    hLoginNeeded: 'A photo on its own has no GitHub username to head the panel with, so only the portrait is available. Print a username to unlock the other layouts.',

    background: 'Background',
    bgRemove: 'Remove',
    bgKeep: 'Keep',
    fSquare: 'Square',
    fCircle: 'Circle',
    hBgFlat: 'Plain backdrop cleared.',
    hBgModel: 'Background cut out with an on-device model.',
    hBgLoading: 'Loading the background model (one time, ~4 MB)…',
    hBgNoPerson: 'No person found to cut out, so the background stays.',
    hBgFail: 'The background model could not be loaded; the background stays.',
    hBgKeep: 'The whole frame is drawn.',

    palette: 'Ink',
    pNeutral: 'Neutral',
    pGreen: 'Green',
    pAmber: 'Amber',
    pPhoto: 'Photo colour',
    cardBg: 'Draw a card behind it',

    charset: 'Characters',
    csFull: 'All ASCII',
    csSymbols: 'Symbols',
    csLetters: 'Letters',

    density: 'Density',
    hDensitySvg: 'Characters per row. The image keeps its size; more columns means smaller, finer glyphs.',
    hNarrow: 'Past 60, the details column starts to get tight.',
    hWide: 'This wide, the block will scroll sideways on phones.',
    zoom: 'Zoom',
    panY: 'Vertical position',

    tone: 'Tone',
    reset: 'Reset',
    brightness: 'Brightness',
    contrast: 'Contrast',
    detail: 'Detail',
    detailHint: 'Local contrast: brings out eyes and features in flat light.',
    sharpness: 'Edges',
    sharpHint: 'How hard characters snap to edges. Low reads like a photo, high like an engraving.',

    or: 'Or',
    ownPhoto: 'Use your own photo',

    preview: 'Preview',
    tDark: 'Dark',
    tLight: 'Light',
    noteSvg: 'How your profile will look in this GitHub theme. Visitors get the version for their own theme automatically.',
    noteText: 'How the README will look on your profile. Plain text cannot follow the theme, so pick the one most of your visitors use.',
    previewEmpty: 'Enter a username and hit Print.',
    singleFiles: 'Single files:',

    details: 'Details',
    detailsHint:
      'These are the rows in the panel. Untick anything you would rather not publish, ' +
      'rewrite a label or a value, or add rows of your own.',
    addRow: 'Add row',
    phLabel: 'Label',
    phValue: 'Value',
    secMain: 'Main',
    secContact: 'Contact',
    secStats: 'Stats',
    removeRow: 'Remove row',

    copy: 'Copy README',
    copied: 'Copied',
    downloadZip: 'Download .zip',
    downloadMd: 'Download',
    footnoteSvg:
      'Make a public repo named exactly like your username. Put README.md and both SVG files from the ' +
      'zip in its root, and GitHub pins the card to the top of your profile.',
    footnoteText:
      'Make a public repo named exactly like your username, put this README.md inside it, and ' +
      'GitHub will pin it to the top of your profile.',
    builtBy: 'Built by',
    inspiredBy: '· Inspired by',
    technique: '· Shape matching after',
    source: 'Source on GitHub',

    stNoUser: 'Enter a username first.',
    stFetching: 'Fetching the profile…',
    stAvatar: 'Loading the avatar and details…',
    stNoUserFound: (l) => `GitHub has no user called “${l}”.`,
    stRate: 'GitHub’s hourly request limit is full. Give it a few minutes, or upload a photo instead.',
    stHttp: (s) => `GitHub answered with ${s}. Try again in a moment.`,
    stPrinted: (n) => `Printed ${n}.`,
    stImgFail: 'That image could not be loaded.',
    stCors: 'The browser would not let us read that avatar. Upload the photo yourself instead.',
    stFileFail: 'That file could not be read.',
    stNeedReadme: 'Nothing to take yet — print a README first.',
    stCopyFail: 'Copying failed. The text is selected, so Ctrl+C will do it.',
  },

  tr: {
    htmlLang: 'tr',
    title: 'greenbar — GitHub profil fotoğrafından ASCII README',
    form: 'form 1047 · sürekli form',
    lede:
      'Bir GitHub kullanıcı adı yaz. greenbar profil fotoğrafını ASCII ile yeniden çizer; her ' +
      'karakteri şekline göre seçtiği için yüzün hatları kaybolmaz. Künyeni yanına dizer ve ' +
      'profiline koyacağın <span class="text-paper">README</span>’yi hazırlar. Her şey bu sekmede ' +
      'olup biter — hiçbir yere dosya yüklenmez, hiçbir repona dokunulmaz.',
    print: 'Bas',
    settings: 'Ayarlar',

    output: 'Çıktı',
    oSvg: 'SVG görsel',
    oText: 'Düz metin',
    hSvg: 'En keskin sonuç: kendi fontumuz, sıkı satırlar, renk ve her GitHub teması için ayrı sürüm. README’nin yanına iki SVG dosyası eklersin.',
    hText: 'Her şey tek bir Markdown kod bloğunda — yüklenecek dosya yok, ama GitHub’ın fontu ve satır aralığı ayrıntıyı sınırlar.',

    layout: 'Düzen',
    lSide: 'Yan yana',
    lStack: 'Alt alta',
    lAscii: 'Portre',
    hSide: 'Portre solda, künyen sağda.',
    hStack: 'Portre üstte, künyen hemen altında.',
    hAscii: 'Yalnızca portre — künye de yok, link de.',
    hLoginNeeded: 'Yalnız başına bir fotoğrafın künyeye yazılacak bir GitHub kullanıcı adı yok, bu yüzden yalnızca portre kullanılabilir. Diğer düzenler için bir kullanıcı adı bas.',

    background: 'Arka plan',
    bgRemove: 'Kaldır',
    bgKeep: 'Koru',
    fSquare: 'Kare',
    fCircle: 'Daire',
    hBgFlat: 'Düz zemin temizlendi.',
    hBgModel: 'Arka plan cihaz üzerinde çalışan bir modelle ayrıldı.',
    hBgLoading: 'Arka plan modeli yükleniyor (bir kerelik, ~4 MB)…',
    hBgNoPerson: 'Ayrılacak bir kişi bulunamadı, arka plan korunuyor.',
    hBgFail: 'Arka plan modeli yüklenemedi; arka plan korunuyor.',
    hBgKeep: 'Karenin tamamı çiziliyor.',

    palette: 'Mürekkep',
    pNeutral: 'Nötr',
    pGreen: 'Yeşil',
    pAmber: 'Kehribar',
    pPhoto: 'Foto rengi',
    cardBg: 'Arkasına kart çiz',

    charset: 'Karakterler',
    csFull: 'Tüm ASCII',
    csSymbols: 'Semboller',
    csLetters: 'Harfler',

    density: 'Yoğunluk',
    hDensitySvg: 'Satır başına karakter. Görsel boyutu sabit kalır; sütun arttıkça karakterler küçülür, ayrıntı artar.',
    hNarrow: "60'ın üstünde künye sütunu daralmaya başlıyor.",
    hWide: 'Bu genişlikte blok telefonda yana kayar.',
    zoom: 'Yakınlaştır',
    panY: 'Dikey konum',

    tone: 'Ton',
    reset: 'Sıfırla',
    brightness: 'Parlaklık',
    contrast: 'Kontrast',
    detail: 'Ayrıntı',
    detailHint: 'Yerel kontrast: düz ışıkta gözleri ve hatları belirginleştirir.',
    sharpness: 'Kenarlar',
    sharpHint: 'Karakterlerin kenarlara ne kadar sert oturduğu. Düşükte fotoğraf, yüksekte gravür gibi.',

    or: 'Veya',
    ownPhoto: 'Kendi fotoğrafını kullan',

    preview: 'Önizleme',
    tDark: 'Koyu',
    tLight: 'Açık',
    noteSvg: 'Profilin bu GitHub temasında böyle görünecek. Ziyaretçiler kendi temalarına uygun sürümü otomatik görür.',
    noteText: 'README profilinde böyle görünecek. Düz metin temaya uyum sağlayamaz; ziyaretçilerinin çoğunun kullandığı temayı seç.',
    previewEmpty: "Kullanıcı adını yaz ve Bas'a tıkla.",
    singleFiles: 'Tek tek dosyalar:',

    details: 'Künye',
    detailsHint:
      'Paneldeki satırlar bunlar. Yayımlamak istemediklerinin işaretini kaldır, ' +
      'etiketini ya da değerini değiştir, veya kendi satırlarını ekle.',
    addRow: 'Satır ekle',
    phLabel: 'Etiket',
    phValue: 'Değer',
    secMain: 'Genel',
    secContact: 'İletişim',
    secStats: 'İstatistik',
    removeRow: 'Satırı sil',

    copy: "README'yi kopyala",
    copied: 'Kopyalandı',
    downloadZip: '.zip indir',
    downloadMd: 'İndir',
    footnoteSvg:
      'Kullanıcı adınla birebir aynı isimde public bir repo aç. Zip’teki README.md ile iki SVG ' +
      'dosyasını reponun köküne koy; GitHub kartı profilinin en üstüne sabitler.',
    footnoteText:
      'Kullanıcı adınla birebir aynı isimde public bir repo aç, bu README.md dosyasını içine koy; ' +
      'GitHub onu profilinin en üstüne sabitler.',
    builtBy: 'Geliştirici:',
    inspiredBy: '· İlham alınan:',
    technique: '· Şekil eşleme yöntemi:',
    source: "GitHub'da kaynak kodu",

    stNoUser: 'Önce bir kullanıcı adı yaz.',
    stFetching: 'Profil alınıyor…',
    stAvatar: 'Avatar ve künye yükleniyor…',
    stNoUserFound: (l) => `GitHub'da "${l}" diye bir kullanıcı yok.`,
    stRate: "GitHub'ın saatlik istek hakkı doldu. Birkaç dakika sonra dene ya da kendi fotoğrafını yükle.",
    stHttp: (s) => `GitHub ${s} döndürdü. Birazdan tekrar dene.`,
    stPrinted: (n) => `${n} basıldı.`,
    stImgFail: 'Bu görsel yüklenemedi.',
    stCors: 'Tarayıcı bu avatarı okumamıza izin vermedi. Fotoğrafı kendin yükle.',
    stFileFail: 'Bu dosya okunamadı.',
    stNeedReadme: 'Henüz alınacak bir şey yok — önce bir README bas.',
    stCopyFail: 'Kopyalanamadı. Metin seçili, Ctrl+C ile alabilirsin.',
  },
};

export const DEFAULT_LANG = 'en';
