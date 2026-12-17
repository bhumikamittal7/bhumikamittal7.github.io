/* Fills the 404 page with a random lost artwork and a random poem. */
(function () {
  const artworks = [
    { file: 'vermeer-the-concert.jpeg', title: 'The Concert by Johannes Vermeer' },
    { file: 'rembrandt-portrait-of-a-young-man.jpg', title: 'Portrait of a Young Man by Rembrandt' },
    { file: 'caravaggio-nativity.jpg', title: 'Nativity with St. Francis and St. Lawrence by Caravaggio' },
    { file: 'manet-chez-tortoni.jpg', title: 'Chez Tortoni by Édouard Manet' },
    { file: 'raphael-portrait-of-a-young-man.jpg', title: 'Portrait of a Young Man by Raphael' },
    { file: 'rembrandt-storm-on-the-lake-of-galilee.jpg', title: 'Christ in the Storm on the Lake of Galilee by Rembrandt' },
    { file: 'van-gogh-vase-with-lychnis.jpeg', title: 'Vase with Lychnis by Vincent van Gogh' },
    { file: 'cezanne-view-of-auvers-sur-oise.png', title: 'View of Auvers-sur-Oise by Paul Cézanne' }
  ];

  // shown when poems.txt cannot be loaded
  const fallbackPoem = {
    urdu: ['سرف اک قدم اٹھا تھا غلط راہ شوق میں', 'منزل تمام عمر مجھے ڈھونڈتی رہی'],
    transliteration: ['sirf ek qadam utha tha ghalat rah-e-shauq men', 'manzil tamam umr mujhe dhundhti rahi'],
    author: '- Abdul Hamid Adam'
  };

  function randomItem(items) {
    return items[Math.floor(Math.random() * items.length)];
  }

  function showArtwork(artwork) {
    const image = document.getElementById('lost-art');
    image.src = '/404/artworks/' + artwork.file;
    image.alt = artwork.title;
    document.getElementById('lost-caption').textContent = artwork.title;
  }

  function showPoem(poem) {
    document.getElementById('poem-urdu').innerHTML = poem.urdu.join('<br>');
    document.getElementById('poem-translit').innerHTML = poem.transliteration.join('<br>');
    document.getElementById('poem-author').textContent = poem.author;
  }

  // The poem in one entry of poems.txt: an URDU: part and a TRANSLIT: part,
  // each of one or more lines, and an AUTHOR: line.
  function parsePoem(entry) {
    const poem = { urdu: [], transliteration: [], author: '' };
    let part = null;

    entry.split('\n').forEach(function (line) {
      let text = line.trim();
      if (text.startsWith('AUTHOR:')) {
        poem.author = text.slice('AUTHOR:'.length).trim();
        return;
      }
      if (text.startsWith('URDU:')) {
        part = poem.urdu;
        text = text.slice('URDU:'.length).trim();
      } else if (text.startsWith('TRANSLIT:')) {
        part = poem.transliteration;
        text = text.slice('TRANSLIT:'.length).trim();
      }
      if (text && part) part.push(text);
    });

    return poem;
  }

  function addAddressToReportLink() {
    const subject = 'Broken link on your website';
    const body = 'Hi Bhumika,\n\nThis link on your website is broken: ' + window.location.href;
    document.getElementById('report-link').href = 'mailto:bhumikamittal@gatech.edu' +
      '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  }

  showArtwork(randomItem(artworks));
  addAddressToReportLink();
  fetch('/404/poems.txt')
    .then(function (response) {
      if (!response.ok) throw new Error('poems.txt: status ' + response.status);
      return response.text();
    })
    .then(function (text) {
      const entries = text.split('---').filter(function (entry) { return entry.trim(); });
      showPoem(parsePoem(randomItem(entries)));
    })
    .catch(function () { showPoem(fallbackPoem); });
})();
