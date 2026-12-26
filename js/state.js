/* ========== state.js — global variables & data ========== */

const APP_VERSION='2026.12.09-1';   /* то же значение, что VERSION в sw.js */

let USERS=[],CHECKINS=[],FRIEND_REQUESTS=[],CHAT_REQUESTS=[],GAME_POSTS=[],GAME_RESPONSES=[],gamesSig='',MESSAGES=[],currentUser=null,chatWithId=null,heartbeatTimer=null,chatPollTimer=null;
const ONLINE_WINDOW=60000; // considered "online" if seen within the last 60s

let map,mapInitDone=false,userMarker=null,currentCoor=null,currentCoorKey='',currentCat='basketball',currentVideoId='';
/* Фильтры карты: виды спорта (можно несколько), расстояние, только бесплатные, только где сейчас кто-то есть */
const FILTER={cats:new Set(['basketball']),dist:0,free:false,now:false,open:false,light:false};
let selectedKey='';   /* площадка, чья карточка открыта */
const catColors={all:{accent:'#38bdf8'},basketball:{accent:'#f26a1b'},football:{accent:'#1fa85a'},workout:{accent:'#e5484d'}};

/* Встроенный (запасной) список площадок — используется, только если база площадок недоступна */
const data=[
{name:"Palova Arena (Немига)",cat:"basketball",typeText:"Открытая баскетбольная арена",coor:[53.9095,27.5492],text:"Профессиональная арена для баскетбола 3х3. Крытый навес, освещение.",surface:"Резина",hasNet:"Ограждение",light:"До 23:00",parking:"Платная",hours:"09:00–23:00",isOpen:true,rating:"\u2B50\u2B50\u2B50\u2B50\u2B50 (4.9)",price:"Платно",img:"",video:"4PPuwVnHl4M"},
{name:"Баскетбол для всех (Дрозды)",cat:"basketball",typeText:"Стритбольный спот",coor:[53.9458,27.4831],text:"8 щитов, 2 корта 3х3. Синтетическое покрытие.",surface:"Синтетика",hasNet:"Без ограждения",light:"До 22:00",parking:"Бесплатная",hours:"08:00–22:00",isOpen:true,rating:"\u2B50\u2B50\u2B50\u2B50\u2B50 (4.8)",price:"Бесплатно",img:"",video:"DWeH8ICaih0"},
{name:"Коробка в парке Челюскинцев",cat:"football",typeText:"Уличная футбольная коробка",coor:[53.9224,27.6166],text:"Популярная коробка в парке. Рядом аттракционы.",surface:"Искусственный газон",hasNet:"Сетка, ограждение",light:"Нет",parking:"У парка",hours:"Круглосуточно",isOpen:true,rating:"\u2B50\u2B50\u2B50\u2B50 (4.2)",price:"Бесплатно",img:"",video:"wK_bFTYEOYA"},
{name:"Поле СОК Олимпийский",cat:"football",typeText:"Профессиональный стадион",coor:[53.9211,27.6115],text:"Поле 110x70 м, натуральный газон, трибуны на 1522 места.",surface:"Натуральный газон",hasNet:"Ограждение, трибуны",light:"Профессиональное",parking:"Бесплатная",hours:"07:00–23:00",isOpen:true,rating:"\u2B50\u2B50\u2B50\u2B50\u2B50 (4.7)",price:"Платно",img:"",video:"KvJRz8yi4tU"},
{name:"Воркаут у Комсомольского озера",cat:"workout",typeText:"Уличный тренажёрный комплекс",coor:[53.9215,27.5385],text:"Антивандальные тренажёры, брусья, турники. У воды.",surface:"Резина",hasNet:"Без ограждения",light:"Освещение дорожек",parking:"У озера",hours:"Круглосуточно",isOpen:true,rating:"\u2B50\u2B50\u2B50\u2B50\u2B50 (4.8)",price:"Бесплатно",img:"",video:"-MEHE3VDDWk"},
{name:"Спортпарк на Столетова",cat:"workout",typeText:"Многофункциональная урбан-зона",coor:[53.9012,27.6045],text:"Воркаут, кроссфит, крупнейший скейт-парк Беларуси.",surface:"Резина + бетон",hasNet:"Частичное",light:"До 23:00",parking:"Платная",hours:"06:00–23:00",isOpen:true,rating:"\u2B50\u2B50\u2B50\u2B50\u2B50 (4.6)",price:"Бесплатно",img:"",video:"VTtPbjGniJ8"}
];
data.forEach(p=>p.key=coorKey(p.coor));
let userLatLng=null;
let activeTab='map';
