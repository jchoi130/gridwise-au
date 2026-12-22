"use strict";

function showView() {
  const home = location.hash === "#household";
  $("#marketView").hidden = $("#period").hidden = home;
  $("#homeView").hidden = $("#homePeriod").hidden = !home;
  for (const link of document.querySelectorAll("nav a")) {
    if (link.hash === (home ? "#household" : "#market")) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  const title = $("nav [aria-current]").textContent;
  $("h1").textContent = title;
  document.title = title + " · GridWise AU";
}
window.addEventListener("hashchange", showView);
showView();

function median(values) {
  values.sort((a,b) => a-b);
  const mid = Math.floor(values.length/2);
  return (values[mid] + values[values.length - 1 - mid]) / 2;
}

function typicalPrices(rows) {
  const buckets = Array.from({length:48}, () => []);
  for (const row of rows) {
    const time = new Date(row.start);
    const weekend = [0,6].includes(time.getUTCDay());
    // AUD/MWh × 100 cents per dollar ÷ 1,000 kWh per MWh.
    buckets[time.getUTCHours() + (weekend ? 24 : 0)].push(row.price / 10);
  }
  if (buckets.some(group => !group.length)) throw Error("Missing hourly prices");
  return buckets.map(median);
}

const clockLabel = h => (h%12 || 12) + (h<12 ? "am" : "pm");
const compact = matchMedia("(max-width: 650px)");
const medium = matchMedia("(max-width: 1250px)");
function drawHeatmap(prices) {
  const low = Math.min(...prices), high = Math.max(...prices);
  const colours = ["#087671","#73d5c2","#baebda","#e5f4e6","#fff0bd","#ffd489","#ffac68","#a63819"];
  const columns = compact.matches ? 6 : medium.matches ? 12 : 24;
  const labels = ["Weekdays","Weekends"];
  const map = $("#heatmap");
  map.replaceChildren();
  $("#key").innerHTML = fmt(low,1)+"¢ " + colours.map(c=>`<i style="background:${c}"></i>`).join("")+" "+fmt(high,1)+"¢";
  for (let start=0;start<24;start+=columns) {
    const hours = Array.from({length:columns}, (_,i)=>start+i);
    const table = document.createElement("table");
    table.setAttribute("aria-label","Median wholesale price in cents per kWh, AEST");
    table.innerHTML = "<thead><tr><th></th>" +
      hours.map(h=>`<th scope="col">${clockLabel(h)}</th>`).join("")+"</tr></thead>";
    const body = table.createTBody();
    for (const [day,label] of labels.entries()) {
      const row = body.insertRow();
      row.innerHTML = `<th scope="row">${label}</th>`;
      for (const h of hours) {
        const price = prices[day*24+h];
        const shade = Math.round((price-low)/(high-low || 1)*(colours.length-1));
        const cell = row.insertCell();
        cell.textContent = fmt(price,1);
        cell.title = label+" at "+clockLabel(h)+" · "+fmt(price,2)+"¢/kWh";
        cell.style.background = colours[shade];
        if (shade === 0 || shade === colours.length-1) cell.style.color = "white";
      }
    }
    map.append(table);
  }
  $("#patterns").innerHTML = labels.map((label,i) => {
    const group = prices.slice(i*24,i*24+24);
    const min = Math.min(...group), max = Math.max(...group);
    if (min === max) return `<span>${label} · ${fmt(min,2)}¢ all day</span>`;
    return `<span><b>${label}</b> · Lowest at ${clockLabel(group.indexOf(min))} (${fmt(min,2)}¢)
      · Highest at ${clockLabel(group.indexOf(max))} (${fmt(max,2)}¢)</span>`;
  }).join("");
}

marketReady.then(() => {
  if (!data || data.length < 168) throw Error("Insufficient history");
  const prices = typicalPrices(data);
  const start = data[0].start, end = data.at(-1).start + hour;
  const timed = new Date(start).getUTCHours() !== 0;
  $("#homePeriod").textContent = date(start,timed)+" – "+date(end-(timed ? 0 : 1),timed)+" AEST";
  drawHeatmap(prices);
  for (const query of [compact, medium]) query.onchange = () => drawHeatmap(prices);
}).catch(() => {
  $("#homePeriod").textContent = "NSW1 · New South Wales & ACT";
  $("#heatmap").textContent = "Hourly prices unavailable. Reload to try again. The calculator still works.";
});

// Example average watts, minutes per run and weekly frequency.
const examples = {
  dryer:[2000,60,3], kettle:[2200,3,14], heater:[1500,120,7],
  tv:[100,180,7], fan:[50,480,7], custom:["","",""]
};
function estimate() {
  const [rate, power, duration, count] = ["tariff","watts","minutes","runs"].map(id=>$("#"+id).valueAsNumber);
  const kWh = power / 1000 * duration / 60;
  const cost = kWh * rate / 100;
  let message = "";
  if (!(rate >= 0)) message = "Enter your rate in cents per kWh.";
  else if (!(power >= .01 && duration >= .01)) message = "Enter positive power and run time (at least 0.01).";
  else if (!Number.isInteger(count) || count < 1) message = "Enter a whole number of runs, at least one.";
  else if (count * duration > 7*24*60) message = "Run time exceeds the hours in a week.";
  else if (!Number.isFinite(cost*count*52)) message = "Check the power and rate.";
  const money = n => message ? "—" : n > 0 && n < .005 ? "< $0.01" : "$"+fmt(n,2);
  $("#energy").textContent = message || (kWh < .001 ? "< 0.001" : fmt(kWh,3))+" kWh per run";
  $("#perRun").textContent = money(cost);
  $("#weekly").textContent = money(cost*count);
  $("#yearly").textContent = money(cost*count*52);
}
function setExample() {
  const values = examples[$("#appliance").value];
  ["watts","minutes","runs"].forEach((id,i)=>$("#"+id).value = values[i]);
  estimate();
}
$("#appliance").onchange = setExample;
for (const input of document.querySelectorAll(".fields input")) input.oninput = estimate;
setExample();
