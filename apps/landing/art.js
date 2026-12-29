// The same drawn art the app uses, placed into the marketing page.
import {poster, heroArt, hydrateGlyphs} from '../apps/web/art.js';

document.querySelectorAll('[data-poster]').forEach(el => { el.innerHTML = poster(el.dataset.poster); });
document.querySelectorAll('[data-hero]').forEach(el => {
  el.innerHTML = heroArt(el.dataset.hero, [{form: '你好', pinyin: 'nǐ hǎo'}]).html;
});
hydrateGlyphs(document);
