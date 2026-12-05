(() => {
  "use strict";

  function shufflePages(pages) {
    const order = pages.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    if (order.every((page, i) => page === i)) order.push(order.shift());
    return order;
  }

  window.openCatRetell = function openCatRetell(host, pages, backToPage) {
    let order = shufflePages(pages);
    let nextPage = 0;
    let wrong = null;
    const cues = ["先点故事开头的那幅画。", "接下来发生了什么？", "最后发生了什么？"];
    host.innerHTML = `<section class="cat-retell"><header class="row-split">
      <h2 tabindex="-1">猫的帽子 · 排图讲故事</h2><button type="button" class="smallbtn" data-action="close-book">合上</button>
      </header><p class="retell-cue" role="status"></p><div class="retell-pictures"></div>
      <div class="stepfoot"><button type="button" class="smallbtn" data-retell="back">回到故事</button>
      <div><button type="button" class="smallbtn" data-retell="undo">撤回上一张</button>
      <button type="button" class="smallbtn" data-retell="restart">重新排图</button></div></div></section>`;
    const stage = host.querySelector(".cat-retell");
    const pictures = stage.querySelector(".retell-pictures");
    const status = stage.querySelector(".retell-cue");
    const undo = stage.querySelector('[data-retell="undo"]');

    function draw() {
      const finished = nextPage === pages.length;
      const sequence = finished ? pages.map((_, i) => i) : order;
      pictures.innerHTML = sequence.map(index => {
        const page = pages[index];
        const art = window.coursePicture(page.art, page.meaning);
        const badge = index < nextPage ? `<span class="retell-number">${index + 1}</span>` : "";
        if (finished) return `<div class="retell-card">${art}${badge}</div>`;
        return `<button type="button" class="retell-card" data-page="${index}"
          aria-disabled="${index < nextPage}">${art}${badge}</button>`;
      }).join("");
      if (wrong !== null) pictures.querySelector(`[data-page="${wrong}"]`).classList.add("retell-retry");
      undo.disabled = nextPage === 0 || finished;
      status.textContent = finished ? "三幅画排好了。讲给家人听，再给故事起个新名字吧！" :
        wrong !== null ? `再看看。${cues[nextPage]}` : cues[nextPage];
    }

    stage.addEventListener("click", event => {
      const card = event.target.closest("[data-page]");
      if (card) {
        const index = Number(card.dataset.page);
        if (index < nextPage) return;
        wrong = index === nextPage ? null : index;
        if (wrong === null) nextPage++;
        draw();
        // Replacing the buttons must keep a keyboard user inside the activity.
        const focusTarget = pictures.querySelector(`[data-page="${index}"]`) || stage.querySelector('[data-retell="restart"]');
        focusTarget.focus({preventScroll:true});
        return;
      }
      switch (event.target.closest("[data-retell]")?.dataset.retell) {
      case "undo":
        nextPage--;
        wrong = null;
        draw();
        pictures.querySelector(`[data-page="${nextPage}"]`).focus({preventScroll:true});
        break;
      case "restart":
        order = shufflePages(pages);
        nextPage = 0;
        wrong = null;
        draw();
        pictures.querySelector("button").focus({preventScroll:true});
        break;
      case "back":
        backToPage();
        host.querySelector('[data-action="retell-cat"]')?.focus({preventScroll:true});
        break;
      }
    });
    draw();
    host.closest("dialog").scrollTop = 0;
    stage.querySelector("h2").focus({preventScroll:true});
  };
})();
