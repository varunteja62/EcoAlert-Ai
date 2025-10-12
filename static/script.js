async function fetchData() {
  const res = await fetch("/get_data");
  const data = await res.json();

  const tbody = document.getElementById("aqi-body");
  tbody.innerHTML = "";

  data.data.forEach(item => {
      const row = document.createElement("tr");

      // Apply color based on AQI value
      let rowClass = "";
      if (item.aqi < 3) rowClass = "aqi-good";        // Green
      else if (item.aqi === 3) rowClass = "aqi-moderate"; // Blue
      else rowClass = "aqi-poor";                     // Red

      row.classList.add(rowClass);

      row.innerHTML = `
          <td>${item.state}</td>
          <td>${item.aqi}</td>
          <td>${item.status}</td>
          <td>${item.pm2_5}</td>
          <td>${item.pm10}</td>
          <td>${item.co}</td>
      `;
      tbody.appendChild(row);
  });
}

document.getElementById("refresh").addEventListener("click", fetchData);
window.onload = fetchData;
