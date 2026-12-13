export const DAYS = ['2027-11-27','2027-11-28','2027-12-01','2027-12-08'];
export const SETTINGS = {
  periods: [['2027-11-26','2027-11-29'],['2027-11-29','2027-12-03'],['2027-12-06','2027-12-10']],
  roomTypes: null, maxParticipants: null, availabilityByPeriod: null,
  participationCents: {choirDay: 4200, individualDay: 5700, miniConcert: 500}, twoNightCents: {choirShared: 24900, choirSingle: 30900, individualShared: 31900, individualSingle: 36900},
  extraNightCents: {shared: {withoutDinner: 9000, withDinner: 9500}, single: {withoutDinner: 12000, withDinner: 12500}},
  breakfastCents: null, lunchCents: null, dinnerCents: null, specialMealsCents: null,
  transfersCents: null, toursCents: null, optionalServicesCents: null, paymentStages: null
};
export const FIELDS = [["choir","text",true],["country","text",true],["city","text",true],["founded","number",false],["type","text",true],["repertoire","area",true],["website","url",false],["social","area",false],["recordings","area",false],["bio","area",true],["conductor","text",true],["representative","text",true],["email","email",true],["phone","tel",true],["whatsapp","tel",false],["singers","number",true],["conductors","number",true],["companions","number",true],["total","number",true],["ages","text",true],["minors","yes",true],["arrival","date",true],["departure","date",true],["nights","nights",true],["accommodation","yes",true],["rooms","number",false],["room_types","text",false],["meals","area",false],["needs","area",false],["special","checkbox",false],["concert","text",false],["joint","checkbox",false],["workshops","checkbox",false],["sacred","checkbox",false],["mass","checkbox",false],["technical","area",false],["duration","number",false],["notes","area",false],["airport","checkbox",false],["tour_transport","checkbox",false],["transport_size","number",false]];
export const STATES = ['Application received','Under review','Proposal sent','Awaiting confirmation','Deposit paid','Confirmed','Fully paid','Cancelled'];
export const MANAGEMENT = ['concerts','tours','transport','total_eur','paid_eur','deadlines','flights','notes'];
const dateValue = value => /^2027-\d\d-\d\d$/.test(value || '') && new Date(value).toJSON()?.slice(0,10) === value;
export function validate(data) {
  const values = {};
  for (const [key,type,required] of FIELDS) {
    const raw = data.get(key);
    const value = typeof raw === 'string' ? raw.trim() : '';
    if (value.length > (type === 'area' ? 2000 : 300) || (required && !value)) throw Error('fields');
    if (type === 'number' && value && !/^\d{1,4}$/.test(value)) throw Error('fields');
    if (type === 'yes' && !['yes','no'].includes(value)) throw Error('fields');
    if (type === 'checkbox' && value && value !== 'yes') throw Error('fields');
    if (type === 'url' && value && !/^https?:\/\/[^\s]+$/i.test(value)) throw Error('fields');
    values[key] = value;
  }
  values.days = [...new Set(data.getAll('days'))];
  values.tours = [...new Set(data.getAll('tours'))];
  if (!values.days.length || values.days.some(day => !DAYS.includes(day)) || values.tours.some(t => !['A','B','C','D','other','none'].includes(t)) || (values.tours.includes('none') && values.tours.length > 1)) throw Error('selection');
  if (data.get('consent') !== 'yes' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email) || +values.singers < 1 || +values.total !== +values.singers + +values.conductors + +values.companions) throw Error('fields');
  const {arrival,departure,nights} = values;
  if (!dateValue(arrival) || !dateValue(departure) || !['2','3','4','5'].includes(nights) ||
      (Date.parse(departure)-Date.parse(arrival))/86400000 !== +nights ||
      values.days.some(day => day < arrival || day > departure)) throw Error('dates');
  const period = SETTINGS.periods.findIndex(([start,end]) => arrival >= start && departure <= end);
  if (period < 0 && values.special !== 'yes' && nights !== '5') throw Error('dates');
  if (values.accommodation === 'yes' && SETTINGS.maxParticipants !== null && +values.total > SETTINGS.maxParticipants && values.special !== 'yes') throw Error('dates');
  return {...values, language:data.get('language') === 'pt' ? 'pt' : 'en', period:period < 0 ? 'individual review' : ['opening','first','second'][period], individualReview: period < 0 || nights === '5' || values.special === 'yes', consent:true};
}
