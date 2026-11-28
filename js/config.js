/* ========== config.js — настройки, которые меняют вручную ========== */

/* Бесплатный ключ для карты CARTO: https://carto.com/basemaps/apikey (придёт на почту).
   Пока пусто — карта работает на обычных тайлах OpenStreetMap. */
const CARTO_KEY='';

/* Куда ведёт ссылка из письма «Сбросить пароль».
   Сейчас здесь адрес опубликованного сайта. Для проверки на компьютере можно временно
   поставить http://localhost:8080/. Этот же адрес должен быть в Supabase:
   Authentication → URL Configuration (Site URL и Redirect URLs). */
const AUTH_REDIRECT_URL='https://mapcourt.github.io/';
