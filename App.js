const $ = id => document.getElementById(id);

const config = window.THIZ_CONFIG;
const select = $("server");
let test = null;
let running = false;

config.servers.forEach(server => {
  const option = document.createElement("option");
  option.value = server.id;
  option.textContent = server.name;
  select.appendChild(option);
});

select.value = config.defaultServer;

function selectedServer() {
  return config.servers.find(s => s.id === select.value);
}

function formatSpeed(value) {
  const n = Number(value) || 0;

  if (n >= 1000) {
    return {
      value: (n / 1000).toFixed(2),
      unit: "Gbps"
    };
  }

  return {
    value: n.toFixed(2),
    unit: "Mbps"
  };
}

function showSpeed(value) {
  const formatted = formatSpeed(value);
  $("speed").textContent = formatted.value;
  $("unit").textContent = formatted.unit;
}

function reset() {
  ["download", "upload", "ping", "jitter"].forEach(id => {
    $(id).textContent = "—";
  });

  showSpeed(0);
}

function startTest() {
  if (running) return;

  if (typeof Speedtest === "undefined") {
    $("message").textContent = "Speedtest engine could not load.";
    return;
  }

  const server = selectedServer();

  if (!server || !server.url) {
    $("message").textContent = "No test server configured.";
    return;
  }

  reset();
  running = true;

  $("start").disabled = true;
  $("start").textContent = "TESTING";
  $("phase").textContent = "STARTING";
  $("message").textContent = "Testing " + server.name;

  test = new Speedtest();

  test.setParameter("url_dl", server.url + "garbage.php");
  test.setParameter("url_ul", server.url + "empty.php");
  test.setParameter("url_ping", server.url + "empty.php");
  test.setParameter("url_getIp", server.url + "getIP.php");

  test.setParameter("time_dl_max", config.downloadTime);
  test.setParameter("time_ul_max", config.uploadTime);
  test.setParameter("count_ping", config.pingCount);

  test.onupdate = data => {
    if (data.testState === 1) {
      $("phase").textContent = "PING";
    } else if (data.testState === 2) {
      $("phase").textContent = "DOWNLOAD";
    } else if (data.testState === 3) {
      $("phase").textContent = "UPLOAD";
    }

    if (data.dlStatus !== undefined) {
      $("download").textContent = Number(data.dlStatus).toFixed(2);
      showSpeed(data.dlStatus);
    }

    if (data.ulStatus !== undefined) {
      $("upload").textContent = Number(data.ulStatus).toFixed(2);
      showSpeed(data.ulStatus);
    }

    if (data.pingStatus !== undefined) {
      $("ping").textContent = Number(data.pingStatus).toFixed(1);
    }

    if (data.jitterStatus !== undefined) {
      $("jitter").textContent = Number(data.jitterStatus).toFixed(1);
    }
  };

  test.onend = aborted => {
    running = false;
    $("start").disabled = false;
    $("start").textContent = "GO";
    $("phase").textContent = aborted ? "STOPPED" : "COMPLETE";
    $("message").textContent = aborted
      ? "Test stopped."
      : "Speed test completed.";
  };

  try {
    test.start();
  } catch (error) {
    running = false;
    $("start").disabled = false;
    $("start").textContent = "GO";
    $("message").textContent = "Could not start test: " + error.message;
  }
}

$("start").addEventListener("click", startTest);

select.addEventListener("change", () => {
  const server = selectedServer();
  $("serverInfo").textContent = server
    ? server.location + " • " + server.url
    : "No server selected";
});

$("serverInfo").textContent =
  selectedServer().location + " • " + selectedServer().url;
