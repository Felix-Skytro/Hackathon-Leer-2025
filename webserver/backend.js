// Express und weitere Module importieren
const express = require('express');
const https = require('https');
const path = require('path');
const session = require('express-session');
const pem = require('pem');
const selfsigned = require('selfsigned');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3100

// Session konfigurieren
/*
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false
}));
*/

// Passport initialisieren
//app.use(passport.initialize());
//app.use(passport.session());

app.use(express.json());

// View-Engine konfigurieren
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Statische Dateien bereitstellen
app.use('/css', express.static(path.join(__dirname, 'public/css')));
app.use('/js', express.static(path.join(__dirname, 'public/js')));
app.use('/img', express.static(path.join(__dirname, 'public/img')));

// Routen - Public
app.get('/', (req, res) => {
  res.render('public/home', { user: req.user });
});

app.get('/home', (req, res) => {
  res.render('public/home', { user: req.user });
});


// 404
app.use((req, res) => {
  res.status(404).render('error/404');
});


function startServer() {
  pem.config({
    pathOpenSSL: 'openssl',
    tempDir: './temp'
  });
  
  console.log('Versuche SSL-Zertifikat mit pem zu erstellen...');
  
  pem.createCertificate({ days: 30, selfSigned: true }, (err, keys) => {
      if (err) {
          console.log(`pem fehlgeschlagen: ${err.message}`);
          console.log('Versuche Fallback mit selfsigned...');
          
          try {
            const attrs = [{ name: 'commonName', value: 'localhost' }];
            const pems = selfsigned.generate(attrs, { days: 30 });
            
            https.createServer({ key: pems.private, cert: pems.cert }, app)
                .listen(PORT, () => {
                    console.log(`✓ HTTPS Server läuft auf https://localhost:${PORT}`);
                    console.log('✓ Selbstsigniertes SSL-Zertifikat wurde mit selfsigned erstellt');
                }
            );
          } catch (selfsignedErr) {
            console.error('Auch selfsigned fehlgeschlagen:', selfsignedErr.message);
            console.log('Fallback: Starte HTTP Server...');
            
            app.listen(PORT, () => {
                console.log(`HTTP Server läuft auf http://localhost:${PORT}`);
                console.log('Hinweis: SSL-Zertifikat konnte nicht erstellt werden. Server läuft im HTTP-Modus.');
            });
          }
          return;
      }

      https.createServer({ key: keys.serviceKey, cert: keys.certificate }, app)
          .listen(PORT, () => {
              console.log(`✓ HTTPS Server läuft auf https://localhost:${PORT}`);
              console.log('✓ Selbstsigniertes SSL-Zertifikat wurde mit pem erstellt');
          }
      );
  });
}

module.exports = { startServer };

startServer();