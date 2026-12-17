/* Sends a visitor from the old address of a moved file or folder to its new one.
   GitHub Pages shows 404.html for every address that does not exist, and
   404.html runs this script first. When you move or rename something, add a
   line here: 'old address': 'new address'. */
(function () {
  // everything inside the folder keeps its name; addresses end in /
  const movedFolders = {
    '/infosec-spring25/': '/teaching/infosec-spring25/',
    '/pataka-algo/': '/research/pataka-demo/',
    '/pataka-times/': '/research/pataka-demo/',
    '/phocus/': '/writings/phocus/',
    '/slides/': '/talks/',
  };

  const movedFiles = {
    '/assets/pdf/efgames.pdf': '/research/notes/efgames.pdf',
    '/assets/pdf/Fibonacci_Survey.pdf': '/research/notes/fibonacci-promys-20.pdf',
    '/assets/pdf/ltl.pdf': '/research/notes/ltl.pdf',
    '/assets/pdf/uArch2024.pdf': '/research/notes/uarch-workshop-2024.pdf',
    '/assets/pdf/dereksTalk.pdf': '/research/notes/writing-papers-and-giving-talks.pdf',
    '/assets/pdf/Philov3_BERT_Accelerator.pdf': '/research/papers/axlam-rsta-25.pdf',
    '/assets/pdf/deBruijn.pdf': '/research/papers/debruijn-discretemath-23.pdf',
    '/assets/bib/pataka.txt': '/research/bibtex/pataka-ganitabharati-24.txt',
    '/assets/pdf/pataka-paper.pdf': '/research/papers/pataka-ganitabharati-24.pdf',
    '/assets/pdf/ugthesis_presentation.pdf': '/research/thesis/rtdf-ugthesis-25-slides.pdf',
    '/assets/pdf/undergrad_thesis_bhumika.pdf': '/research/thesis/rtdf-ugthesis-25.pdf',

    '/assets/pdf/infosec/Lecture1and2.pdf': '/teaching/infosec-spring25/lectures/lecture-1-and-2.pdf',
    '/assets/pdf/infosec/Lecture3.pdf': '/teaching/infosec-spring25/lectures/lecture-3.pdf',
    '/assets/pdf/infosec/Lecture4.pdf': '/teaching/infosec-spring25/lectures/lecture-4.pdf',
    '/assets/pdf/infosec/Lecture5.pdf': '/teaching/infosec-spring25/lectures/lecture-5.pdf',
    '/assets/pdf/infosec/Lecture6.pdf': '/teaching/infosec-spring25/lectures/lecture-6.pdf',
    '/assets/pdf/infosec/Lecture7.pdf': '/teaching/infosec-spring25/lectures/lecture-7.pdf',
    '/assets/pdf/infosec/Lecture8.pdf': '/teaching/infosec-spring25/lectures/lecture-8.pdf',
    '/assets/pdf/infosec/Lecture9.pdf': '/teaching/infosec-spring25/lectures/lecture-9.pdf',
    '/assets/pdf/infosec/InfoSec_Lecture_Notes.pdf': '/teaching/infosec-spring25/lectures/lecture-notes.pdf',
    '/assets/pdf/DataStructures.pdf': '/teaching/syllabi/data-structures.pdf',
    '/assets/pdf/DiscreteMathematics.pdf': '/teaching/syllabi/discrete-mathematics.pdf',
    '/assets/pdf/ICP.pdf': '/teaching/syllabi/introduction-to-computer-programming.pdf',
    '/assets/pdf/ScienceComm.pdf': '/teaching/syllabi/science-communication.pdf',
    '/assets/pdf/STBG.pdf': '/teaching/syllabi/strategy-through-board-games.pdf',
    '/assets/pdf/techlaw.pdf': '/teaching/syllabi/technology-law-and-policy.pdf',
    '/assets/pdf/GameDesign.pdf': '/teaching/workshops/game-design.pdf',
    '/assets/pdf/Microcontroller.pdf': '/teaching/workshops/microcontrollers.pdf',
    '/assets/pdf/PiPong.pdf': '/teaching/workshops/pong-with-pi-pico.pdf',

    '/assets/pdf/deBruijn_presentation.pdf': '/talks/debruijn-mathcolloquium-22.pdf',
    '/assets/pdf/iciss-secrets-2026.pdf': '/talks/secrets-iciss-26.pdf',
    '/assets/pdf/iciss-trust-2026.pdf': '/talks/trust-iciss-26.pdf',
    '/assets/pdf/ntt_presentation.pdf': '/talks/ntt-pqcworkshop-24.pdf',
    '/assets/pdf/POMDP.pdf': '/talks/pomdp-rlcourse-25.pdf',

    '/assets/img/prof_pic.jpg': '/home/prof_pic.jpg',

    '/assets/pdf/CS_2361_Project_Report.pdf': '/more/univeda-report.pdf',
  };

  // The new address of [path], or null when nothing at that address has moved.
  function newAddressOf(path) {
    if (path in movedFiles) return movedFiles[path];

    for (const [oldFolder, newFolder] of Object.entries(movedFolders)) {
      if (path + '/' === oldFolder) return newFolder;
      if (path.startsWith(oldFolder)) return newFolder + path.slice(oldFolder.length);
    }
    return null;
  }

  const newAddress = newAddressOf(window.location.pathname);
  if (newAddress) window.location.replace(newAddress + window.location.search + window.location.hash);
})();
