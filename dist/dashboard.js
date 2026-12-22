"use strict";

const $ = selector => document.querySelector(selector);
const fmt = (n, digits = 0) => n.toLocaleString("en-AU", {
  minimumFractionDigits: digits, maximumFractionDigits: digits
});
// Treat market clock readings as UTC for arithmetic so browser DST never shifts them.
const date = (ms, hour = false) => new Date(ms).toLocaleString("en-AU", {
  timeZone: "UTC", day: "numeric", month: "short", year: "numeric",
  ...(hour && {hour: "2-digit", minute: "2-digit", hourCycle: "h23"})
});
const hour = 3600000;
let data, selected, points, step, scaleX;

function aggregate(rows) {
  const values = key => rows.map(row => row[key]);
  const sum = key => values(key).reduce((a,b) => a+b, 0);
  return {
    start: rows[0].start,
    price: sum("price") / rows.length,
    demand: sum("demand") / rows.length,
    peak: Math.max(...values("peak")),
    peakDemand: Math.max(...values("peakDemand")),
    spikes: sum("spikes")
  };
}

function render(hours) {
  selected = data.slice(-hours);
  step = hours > 168 ? 24 : 1;
  points = [];
  for (let i=0; i<hours; i+=step) points.push(aggregate(selected.slice(i,i+step)));
  for (const button of document.querySelectorAll("#ranges button")) {
    button.setAttribute("aria-pressed", +button.dataset.hours === hours);
  }
  const start = selected[0].start;
  const end = start + hours*hour;
  const showTime = hours === 24 || new Date(start).getUTCHours() !== 0;
  $("#period").textContent = date(start,showTime)+" – "+date(end-(showTime ? 0 : 1),showTime)+" AEST";
  const total = aggregate(selected);
  $("#metrics").innerHTML = [
    ["Average price","price"], ["Peak price","peak"],
    ["Average demand","demand"], ["Peak demand","peakDemand"]
  ].map(([title,key]) => {
    const price = key === "price" || key === "peak";
    return `<div class="metric ${price ? "price":"demand"}">${title}<div><strong>${price ? "$"+fmt(total[key],2) : fmt(total[key])}</strong>
      <small>${price ? "AUD/MWh" : "MW"}</small></div>
</div>`;
  }).join("");
  $("#caption").textContent = (step === 1 ? "Hourly" : "24-hour") +
    " averages · "+fmt(hours*12)+" five-minute observations";
  $("#summary").textContent = fmt(total.spikes)+" of "+fmt(hours*12)+
    " five-minute intervals exceeded the threshold.";
  $("#time").textContent = (step === 1 ? "Hour" : "24 hours")+" starting (AEST)";
  $("tbody").innerHTML = points.slice().reverse().map(p =>
    `<tr><td>${date(p.start,showTime || step === 1)}</td><td>${fmt(p.price,2)}</td>
     <td>${fmt(p.peak,2)}</td><td>${fmt(p.demand,2)}</td><td>${p.spikes}</td></tr>`
  ).join("");
  draw();
}

const visible = key => $("#"+key).getAttribute("aria-pressed") === "true";
function draw() {
  if (!points || !$("#plot").clientWidth) return;
  $("#tip").hidden = true;
  const width = $("#plot").clientWidth, bottom = $("#plot").clientHeight - 32;
  const margin = width < 500 ? 48 : 56;
  scaleX = i => margin + i*(width-2*margin)/(points.length-1);
  const y = fraction => bottom - (bottom-10)*fraction;
  let svg = "";
  for (let i=0;i<=5;i++) {
    svg += `<path d="M${margin} ${y(i/5)}H${width-margin}" stroke="#dce5ea"/>`;
  }
  const ticks = Math.min(Math.floor((width-margin*2)/68)+1, selected.length===168 ? 7 : 9);
  for (let i=0;i<ticks;i++) {
    const index = ticks === 7 && selected.length === 168 ? i*24 :
      Math.round(i*(points.length-1)/(ticks-1));
    const t = new Date(points[index].start);
    const label = selected.length===24 ? t.toISOString().slice(11,16) :
      t.toLocaleDateString("en-AU",{day:"numeric",month:"short",timeZone:"UTC"});
    svg += `<text x="${scaleX(index)}" y="${bottom+23}" text-anchor="middle">${label}</text>`;
  }
  for (const key of ["price","demand"]) {
    const left = key === "price";
    $(".axes span:"+(left?"first":"last")+"-child").style.visibility = visible(key)?"visible":"hidden";
    if (!visible(key)) continue;
    const values = points.map(p=>p[key]);
    const low = Math.min(...values), high = Math.max(...values);
    const unit = 10 ** Math.floor(Math.log10((high-low || 1)/5));
    const gap = Math.ceil((high-low || 1)/4/unit)*unit;
    const base = Math.floor(low/gap)*gap;
    for (let i=0;i<=5;i++) {
      svg += `<text x="${left?margin-8:width-margin+8}" y="${y(i/5)+4}"
        text-anchor="${left?"end":"start"}">${fmt(base+i*gap,unit<1?2:0)}</text>`;
    }
    const line = values.map((v,i)=>[scaleX(i),y((v-base)/(5*gap))]).join(" ");
    svg += `<linearGradient id="fill-${key}" x2="0" y2="1">
      <stop stop-color="var(--${key})" stop-opacity=".14"/>
      <stop offset="1" stop-color="var(--${key})" stop-opacity=".01"/></linearGradient>
      <polygon points="${margin},${bottom} ${line} ${width-margin},${bottom}" fill="url(#fill-${key})"/>
      <polyline points="${line}" stroke="var(--${key})" stroke-width="2.6"
        stroke-linejoin="round" fill="none"/>`;
  }
  $("#chart").innerHTML = svg+'<path id="cursor" stroke="#74869a" stroke-dasharray="3 3"/>';
}

let cursor = 0;
function inspect(index) {
  cursor = Math.max(0,Math.min(points.length-1,index));
  const p = points[cursor], tip = $("#tip"), x = scaleX(cursor);
  $("#cursor").setAttribute("d",`M${x} 8V${$("#plot").clientHeight-32}`);
  tip.innerHTML = date(p.start,true)+" AEST"+
    (visible("price") ? "<br>Price · $"+fmt(p.price,2)+"/MWh" : "")+
    (visible("demand") ? "<br>Demand · "+fmt(p.demand)+" MW" : "");
  tip.hidden = false;
  tip.style.left = Math.max(0,Math.min($("#plot").clientWidth-tip.offsetWidth,
    x>$("#plot").clientWidth/2 ? x-tip.offsetWidth-10 : x+10))+"px";
}
$("#plot").onpointermove = event => inspect(Math.round(
  (event.clientX-$("#plot").getBoundingClientRect().left-scaleX(0))/(scaleX(1)-scaleX(0))));
$("#plot").onpointerdown = $("#plot").onpointermove;
$("#plot").onfocus = () => inspect(0);
$("#plot").onblur = $("#plot").onpointerleave = () => {
  $("#tip").hidden = true;
  $("#cursor").removeAttribute("d");
};
$("#plot").onkeydown = event => {
  if (event.key === "ArrowRight") inspect(cursor+1);
  if (event.key === "ArrowLeft") inspect(cursor-1);
  if (event.key === "Escape") $("#plot").onblur();
};
new ResizeObserver(draw).observe($("#plot"));
for (const key of ["price","demand"]) {
  $("#"+key).onclick = () => {
    $("#"+key).setAttribute("aria-pressed",!visible(key));
    if (!visible("price") && !visible("demand")) {
      $(key==="price"?"#demand":"#price").setAttribute("aria-pressed",true);
    }
    draw();
  };
}
$("#download").onclick = () => {
  const csv = ["hour_start_AEST,avg_AUD_MWh,avg_MW,peak_AUD_MWh,peak_MW,intervals_above_300",
    ...selected.map(p => [new Date(p.start).toISOString().slice(0,16),p.price,p.demand,
      p.peak,p.peakDemand,p.spikes].join(","))].join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv], {type:"text/csv"}));
  link.download = "NSW1-"+selected.length+"h.csv";
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
};

$("#ranges").inert = true;
async function load() {
  const response = await fetch("./market.json",{cache:"no-cache"});
  if (!response.ok) throw Error(response.status);
  data = await response.json();
  const buttons = document.querySelectorAll("#ranges button");
  if (data.length < 168) throw Error("Incomplete snapshot");
  for (const button of buttons) button.disabled = +button.dataset.hours > data.length;
  for (const row of data) row.start = Date.parse(row.start+"Z");
  $("#report").hidden = false;
  $("#ranges").inert = false;
  $("#download").disabled = false;
  for (const button of document.querySelectorAll("#ranges button")) {
    button.onclick = () => render(+button.dataset.hours);
  }
  render(168);
}
const marketReady = load().catch(error => {
  console.error(error);
  $("#period").textContent = "Market data unavailable. Check market.json and reload the page.";
});
