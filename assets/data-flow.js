(() => {
  const steps = {
    web: ["Capture the signup", "I make sure the form saves the signup and passes along the campaign that brought the visitor to your site."],
    tracking: ["Count real signups", "I set up an event that fires after the form succeeds. I test failed submissions and repeat clicks so they don’t inflate your signup count."],
    email: ["Trace the click", "I tag the links in each email so I can trace a visit back to the campaign and the specific message that prompted it."],
    crm: ["Find the sale", "I find the contact and the closed deal in your customer relationship management system (CRM). That tells us which signups became paying customers."],
    connect: ["Connect the platforms", "I set up scheduled imports for clicks, signups, and deals. When a platform lacks a ready-made connection, I build one and check that records arrive on time."],
    store: ["Store the records", "I bring the data into a shared warehouse and keep the original records so we can trace a number in a report back to its source."],
    sql: ["Count each customer once", "We agree on what counts as a new customer. I match each sale to a signup and its first tracked campaign, remove duplicates, and flag sales we can’t match."],
    chart: ["Compare campaigns", "I put signups, new customers, and conversion rates side by side so you can see which campaigns lead to sales."],
    notify: ["Flag a sudden drop", "If signups fall below the expected range, I send your team a chat message or email with the affected campaign and a link to investigate."],
    auto: ["Handle the follow-up", "When a prospect becomes a customer, I can automatically stop the sales emails and start the onboarding sequence."]
  };
  const flow = document.getElementById('flow');
  const svg = document.getElementById('routes');
  const toggle = document.getElementById('motion');
  const buttons = [...flow.querySelectorAll('button')];
  const panel = document.getElementById('explain');
  const mobile = matchMedia('(max-width: 720px)');
  const sections = document.querySelectorAll('.tool-section');
  function setToolLayout() {
    sections.forEach(section => { section.open = !mobile.matches; });
  }
  setToolLayout();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reduced.matches;
  let visible = false;
  let selected = 'web';
  const edges = [
    ...['web', 'tracking', 'email', 'crm'].map(source => [source, 'connect']),
    ['connect', 'store'], ['store', 'sql'],
    ...['chart', 'notify', 'auto'].map(output => ['sql', output])
  ];

  function playback() {
    toggle.hidden = false;
    toggle.textContent = paused ? 'Play motion' : 'Pause motion';
    if (paused || !visible) svg.pauseAnimations();
    else svg.unpauseAnimations();
  }
  toggle.onclick = () => { paused = !paused; playback(); };
  reduced.onchange = () => { paused = reduced.matches; playback(); };
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    playback();
  }).observe(flow);

  function highlight() {
    for (const line of svg.children) {
      line.classList.toggle('lit', line.dataset.steps.split(' ').includes(selected));
    }
  }
  function showStep() {
    const [title, description] = steps[selected];
    // The toolbox is the source of truth for both names and logos.
    const tools = document.querySelectorAll('[data-tools="' + selected + '"] [data-icon]');
    panel.querySelector('h3').textContent = title;
    panel.querySelector('p').textContent = description;
    panel.querySelector('ul').replaceChildren(...Array.from(tools, tool => {
      const item = document.createElement('li');
      const logo = new Image(27, 27);
      logo.src = 'assets/platforms/' + tool.dataset.icon;
      logo.alt = '';
      item.append(logo, tool.textContent);
      return item;
    }));
  }
  showStep();
  for (const button of buttons) {
    button.onclick = () => {
      selected = button.dataset.step;
      buttons.forEach(b => b.setAttribute('aria-pressed', b === button));
      showStep();
      if (!mobile.matches && panel.getBoundingClientRect().bottom > innerHeight) {
        panel.scrollIntoView({ block: 'nearest', behavior: reduced.matches ? 'instant' : 'smooth' });
      }
      highlight();
    };
  }

  // Route between the actual button edges, including after fonts load or labels wrap.
  function draw() {
    const box = flow.getBoundingClientRect();
    function port(name, exit, vertical) {
      const rect = flow.querySelector('[data-step="'+name+'"]').getBoundingClientRect();
      const x = rect.left - box.left;
      const y = rect.top - box.top;
      return vertical ? [x + rect.width/2, y + (exit ? rect.height : 0)]
                      : [x + (exit ? rect.width : 0), y + rect.height/2];
    }
    svg.innerHTML = edges.map(([from,to],i) => {
      // On phones, sources feed down into a horizontal row, then branch down again.
      const vertical = mobile.matches && (to === 'connect' || from === 'sql');
      const [x,y] = port(from,true,vertical);
      const [u,v] = port(to,false,vertical);
      const mx = (x+u)/2, my = (y+v)/2;
      const curve = vertical ? 'M'+x+' '+y+' C'+x+' '+my+' '+u+' '+my+' '+u+' '+v
                             : 'M'+x+' '+y+' C'+mx+' '+y+' '+mx+' '+v+' '+u+' '+v;
      const seconds = (1.65 + Math.hypot(x-u,y-v)/150);
      const dots = [0,1].map(j =>
        '<circle r="'+(j ? 3 : 4.5)+'"><animateMotion path="'+curve+'" begin="-'+
        (seconds*(i*.21+j*.5))+'s" dur="'+seconds+'s" repeatCount="indefinite"/></circle>'
      ).join('');
      return '<g data-steps="'+from+' '+to+'"><path d="'+curve+'"/>'+dots+'</g>';
    }).join('');
    highlight();
    playback();
  }
  const observer = new ResizeObserver(draw);
  observer.observe(flow);
  buttons.forEach(b => observer.observe(b));
  mobile.onchange = () => { setToolLayout(); draw(); };
})();
