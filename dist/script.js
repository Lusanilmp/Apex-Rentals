const $ = id => document.getElementById(id);
const fleet = [
  ['Mercedes-Benz V250 / V300','Executive vans','vclass','R6,500–R7,500 / day',6500,7500],
  ['Hyundai Staria','Executive vans','staria','R3,500 / day',3500,3500],
  ['Volkswagen Polo','Daily hire','polo','Request a quote'],
  ['Ford Mustang','Luxury & sports','mustang','R6,500–R7,500 / day',6500,7500],
  ['Ford Raptor','Luxury & sports','raptor','R6,500–R7,500 / day',6500,7500],
  ['Mercedes-Benz luxury sedan','Luxury & sports','luxury','R6,500–R7,500 / day',6500,7500],
  ['Hyundai H-1','Executive vans','h1','Request a quote'],
  ['Volkswagen sedan','Daily hire','sedan','Request a quote'],
  ['Nissan sedan','Daily hire','nissan','Request a quote']
];
const slides = [
  ['vclass','Mercedes-Benz V-Class','Mercedes-Benz executive van with an APEX plate'],
  ['cabin','Executive cabin','Leather passenger seating and panoramic roof'],
  ['mustang','Ford Mustang','Ford Mustang with an APEX plate']
];
let slide = 0, selected = fleet[0];
function moveSlide(step) {
  slide = (slide + step + slides.length) % slides.length;
  const [image, caption, alt] = slides[slide];
  $('heroPhoto').src = 'assets/'+image+'.webp';
  $('heroPhoto').alt = alt;
  $('caption').textContent = caption;
  $('slideCount').textContent = '0'+(slide+1)+' / 03';
}
$('prev').onclick = () => moveSlide(-1);
$('next').onclick = () => moveSlide(1);
function paintFleet(category) {
  $('cards').replaceChildren();
  for (const car of fleet.filter(car => category === 'All vehicles' || car[1] === category)) {
    const article = document.createElement('article');
    article.className = 'card';
    article.innerHTML = '<img loading="lazy"><div class="card-body"><small></small><h3></h3><div class="cardfoot"><span></span><button type="button">Enquire</button></div></div>';
    const img = article.querySelector('img');
    img.src = 'assets/'+car[2]+'.webp';
    img.alt = car[0];
    article.querySelector('small').textContent = car[1].toUpperCase();
    article.querySelector('h3').textContent = car[0];
    article.querySelector('span').textContent = car[3];
    const button = article.querySelector('button');
    button.setAttribute('aria-label','Enquire about '+car[0]);
    button.onclick = () => openBooking(car);
    $('cards').append(article);
  }
  for (const button of $('filters').children) button.setAttribute('aria-pressed',button.textContent === category);
}
for (const filter of ['All vehicles','Daily hire','Executive vans','Luxury & sports']) {
  const button = document.createElement('button');
  button.textContent = filter;
  button.onclick = () => paintFleet(filter);
  $('filters').append(button);
}
paintFleet('All vehicles');
const dateInSA = new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Johannesburg',year:'numeric',month:'2-digit',day:'2-digit'});
function nextDay(value) {
  const day = new Date(value+'T12:00:00Z');
  day.setUTCDate(day.getUTCDate()+1);
  return day.toISOString().slice(0,10);
}
function setLimits(start,end) {
  start.min = nextDay(dateInSA.format(new Date()));
  end.min = nextDay(start.value >= start.min ? start.value : start.min);
}
for (const [a,b] of [['pickup','dropoff'],['start','end']]) {
  setLimits($(a),$(b));
  $(a).addEventListener('input',()=>setLimits($(a),$(b)));
}
$('dates').onclick = () => {
  setLimits($('pickup'),$('dropoff'));
  if ($('pickup').reportValidity() && $('dropoff').reportValidity()) {
    $('fleet').scrollIntoView();
    $('filters').firstElementChild.focus({preventScroll:true});
  }
};
function openBooking(car) {
  selected = car;
  $('request').reset();
  $('vehicle').textContent = car[0];
  $('rate').textContent = car[3];
  $('start').value = $('pickup').value;
  $('end').value = $('dropoff').value;
  setLimits($('start'),$('end'));
  estimate();
  $('booking').showModal();
}
function estimate() {
  const days = ($('end').valueAsNumber-$('start').valueAsNumber)/86400000;
  let message = 'Apex will confirm the total and any applicable deposit.';
  if (days>0 && selected[4] && $('start').validity.valid && $('end').validity.valid) {
    const money = amount => 'R'+amount.toLocaleString('en-US');
    const high = selected[5]===selected[4]?'':'–'+money(days*selected[5]);
    message = 'Estimated vehicle hire for '+days+(days===1?' day: ':' days: ')+money(days*selected[4])+high+'. Chauffeur and deposit quoted separately.';
  }
  $('estimate').textContent = message;
}
$('request').oninput = estimate;
$('close').onclick = () => $('booking').close();
$('request').onsubmit = event => {
  event.preventDefault();
  setLimits($('start'),$('end'));
  if (!$('request').reportValidity()) return;
  const message = ['Hello Apex Rentals, please confirm availability and a quote for '+selected[0]+'.',
    'Dates: '+$('start').value+' to '+$('end').value,
    'Pick-up: '+$('location').value.trim(), 'Destination: '+$('destination').value.trim(),
    'Chauffeur: '+($('driver').checked?'Requested':'No'), 'Preferred payment: '+$('method').value].join('\n');
  location.href = 'https://wa.me/27681954265?text='+encodeURIComponent(message);
};
$('checkout').onsubmit = async event => {
  event.preventDefault();
  const reference = $('reference').value.trim().toUpperCase();
  const status = $('payStatus');
  if (!/^[A-F0-9]{24}$/.test(reference)) {
    status.textContent = 'Enter the 24-character checkout reference issued by Apex.';
    return;
  }
  $('pay').disabled = true;
  status.textContent = 'Looking up your booking…';
  try {
    const digest = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(reference));
    const key = Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
    const response = await fetch('quotes/'+key+'.json',{cache:'no-store'});
    if (!response.ok || !response.headers.get('content-type')?.includes('json')) {
      status.textContent = 'Reference unavailable. Check your quote or request a payment link from Apex.';
      return;
    }
    const url = new URL((await response.json()).link);
    if (url.protocol !== 'https:' || !['www.payfast.co.za','payfast.co.za','payment.payfast.io'].includes(url.host) || url.username || url.password || url.pathname === '/') throw Error();
    location.assign(url.href);
  } catch {
    status.textContent = 'Checkout could not open. Try again or contact Apex for your payment link.';
  } finally {
    $('pay').disabled = false;
  }
};
