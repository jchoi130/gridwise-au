"use strict";

const intervalMinutes = 5;
const minute = 60000;
const previewSize = 3;

function spikeEvents(rows) {
  const events = [];
  for (const row of rows) {
    if (!row.spikes) continue;
    // Older snapshots only counted intervals. Their positions cannot be inferred.
    if (!Array.isArray(row.spikeReadings) || row.spikeReadings.length !== row.spikes) return null;
    for (const reading of row.spikeReadings) {
      if (!Array.isArray(reading)) return null;
      const [offset, price] = reading;
      if (!Number.isInteger(offset) || offset < 0 || offset >= 60 ||
          offset % intervalMinutes || !Number.isFinite(price)) return null;
      const start = row.start + offset * minute;
      const last = events.at(-1);
      if (last && last.start + last.minutes * minute === start) {
        last.minutes += intervalMinutes;
        last.peak = Math.max(last.peak, price);
      } else {
        events.push({start, minutes: intervalMinutes, peak: price});
      }
    }
  }
  return events;
}

function duration(minutes) {
  const hours = Math.floor(minutes / 60), rest = minutes % 60;
  return [hours && hours+"h", rest && rest+"m"].filter(Boolean).join(" ");
}

function renderSpikes(rows, count, previous) {
  const events = spikeEvents(rows);
  const summary = $("#summary");
  $("#events").hidden = !events?.length;
  if (!count) {
    summary.textContent = "No five-minute prices exceeded $300/MWh in this range.";
    return;
  }
  summary.textContent = fmt(count)+" of "+fmt(rows.length*12)+" five-minute intervals exceeded $300/MWh. ";
  if (!events) {
    summary.textContent += "Refresh the market snapshot to see individual events.";
    return;
  }
  summary.textContent += "Consecutive intervals count as one event.";
  $("#eventCount").textContent = fmt(events.length);
  $("#longest").textContent = duration(Math.max(...events.map(event => event.minutes)));
  $("#elevated").textContent = duration(count * intervalMinutes);

  // Only the selected portion contributes to duration and peak.
  const first = events[0], last = events.at(-1);
  if (first.start === rows[0].start && (!previous || previous.spikes)) {
    const offset = previous?.spikeReadings?.at(-1)?.[0];
    if (offset == null) first.note = "May have started earlier";
    else if (previous.start + (offset + intervalMinutes) * minute === first.start) first.note = "Started earlier";
  }
  if (last.start + last.minutes * minute === rows.at(-1).start + hour) {
    last.note = last.note ? "Spans entire range" : "May continue";
  }
  if (first.note || last.note) summary.textContent += " Durations and peaks cover only this range.";
  renderEventTable(events);
}

function renderEventTable(events) {
  let sort = "peak", descending = true, expanded = false;
  const more = $("#moreEvents");
  const buttons = document.querySelectorAll("#events th button");
  function showRows() {
    for (const button of buttons) {
      const header = button.closest("th");
      if (button.dataset.sort === sort) header.setAttribute("aria-sort", descending ? "descending" : "ascending");
      else header.removeAttribute("aria-sort");
    }
    events.sort((a,b) => (descending ? -1 : 1) * (a[sort] - b[sort]) || b.start - a.start);
    const visible = expanded ? events : events.slice(0, previewSize);
    $("#eventRows").innerHTML = visible.map(event =>
      `<tr><td>${date(event.start,true)}${event.note ? "<small>"+event.note+"</small>" : ""}</td>
       <td>${duration(event.minutes)}</td><td>${fmt(event.peak,2)}</td></tr>`
    ).join("");
    $("#events .scroll").scrollTop = 0;
    more.hidden = events.length <= previewSize;
    more.setAttribute("aria-expanded", expanded);
    more.textContent = expanded ? "Show fewer events" : "View all "+fmt(events.length)+" events";
  }
  for (const button of buttons) {
    button.onclick = () => {
      descending = sort !== button.dataset.sort || !descending;
      sort = button.dataset.sort;
      showRows();
    };
  }
  more.onclick = () => {
    expanded = !expanded;
    showRows();
  };
  showRows();
}
