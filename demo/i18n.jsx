// The Thai page is demo/index.html, the English page is demo/en/index.html. Both load main.jsx.
export const EN = document.documentElement.lang === "en";
/** Text for the page being shown: tr("ข้อความไทย", "English text"). */
export const tr = (th, en) => (EN ? en : th);

/** Thai / English switch for the top bar. Keeps the #section the reader is on. */
export const LangSwitch = () => {
  const base = import.meta.env.BASE_URL;
  const go = (path) => (e) => {
    e.currentTarget.href = path + window.location.hash;
  };
  return (
    <div className="lang-switch" role="group" aria-label={tr("ภาษา", "Language")}>
      <a href={base} lang="th" hrefLang="th" aria-current={EN ? undefined : "page"} onClick={go(base)}>
        ไทย
      </a>
      <a href={`${base}en/`} lang="en" hrefLang="en" aria-current={EN ? "page" : undefined} onClick={go(`${base}en/`)}>
        EN
      </a>
    </div>
  );
};
