/**
 * AETHRION — JSON-LD structured data fallback
 * Version: 2026-11-10
 *
 * The homepage contains its primary, crawlable JSON-LD graph inline. This file
 * must not append a second Organization/WebSite graph when that inline graph
 * already exists. It only supplies a fallback for pages that have no AETHRION
 * graph at all.
 */
(function () {
  'use strict';

  if (typeof document === 'undefined') return;

  // Add a first-party, keyboard-accessible link to the narrated product tour.
  // This is independent of JSON-LD fallback handling below.
  function addVideoGuideLink() {
    function insertLink() {
      if (document.querySelector('a[href="/aethrion-video-rehberi.html"][data-aethrion-video-guide]')) return;
      var nav = document.querySelector('.nav-links');
      if (!nav) return;
      var item = document.createElement('li');
      var link = document.createElement('a');
      link.href = '/aethrion-video-rehberi.html';
      link.setAttribute('data-aethrion-video-guide', 'true');
      link.setAttribute('aria-label', 'AETHRION sesli video rehberini izle');
      link.textContent = '▶ Sesli Video Rehberi';
      item.appendChild(link);
      var guide = nav.querySelector('a[href*="bana-ogret.html"]');
      if (guide && guide.parentNode) guide.parentNode.insertBefore(item, guide.nextSibling);
      else nav.appendChild(item);
    }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', insertLink, { once: true });
    } else {
      insertLink();
    }
  }
  addVideoGuideLink();

  function hasAethrionGraph() {
    var nodes = document.querySelectorAll('script[type="application/ld+json"]');
    for (var i = 0; i < nodes.length; i++) {
      try {
        var parsed = JSON.parse(nodes[i].textContent || '');
        var graph = Array.isArray(parsed['@graph']) ? parsed['@graph'] : [parsed];
        if (graph.some(function (node) {
          return node && node['@type'] === 'Organization' && node.name === 'AETHRION';
        })) return true;
      } catch (e) {}
    }
    return false;
  }

  if (document.querySelector('script[data-aethrion-jsonld="true"]') || hasAethrionGraph()) return;

  var siteUrl = 'https://aethrion.dev/';
  var graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {"@type":"Organization","@id":"https://emsyllis.tech/#organization","name":"EMSYLLIS","alternateName":"EMSYLLIS Group","url":"https://emsyllis.tech/","logo":{"@type":"ImageObject","url":"https://emsyllis.tech/assets/brand-mark.svg"},"email":"emsyllis.contact@gmail.com","description":"Independent technology and innovation umbrella brand for a portfolio of software, artificial intelligence, digital trust and emerging-technology projects."},
      {
        '@type': 'Organization',
        '@id': siteUrl + '#organization',
        name: 'AETHRION',
        url: siteUrl,
        parentOrganization: { '@id': 'https://emsyllis.tech/#organization' },
        description: 'A browser-based AI, developer and creative productivity ecosystem.',
        logo: { '@type': 'ImageObject', url: siteUrl + 'logo.svg' },
        sameAs: [
          'https://www.instagram.com/aethrion.official/',
          'https://whatsapp.com/channel/0029VbCpnvuG8l5FQVQMLy1U'
        ]
      },
      {
        '@type': 'WebSite',
        '@id': siteUrl + '#website',
        url: siteUrl,
        name: 'AETHRION',
        alternateName: 'AETHRION — Intelligence Without Limits',
        description: 'AI conversation, browser-supported voice interaction, developer resources and creative workspaces.',
        inLanguage: ['tr', 'en'],
        publisher: { '@id': siteUrl + '#organization' }
      },
      {
        '@type': 'WebApplication',
        '@id': siteUrl + '#webapplication',
        name: 'AETHRION',
        alternateName: ['AETHRION AI', 'AETHRION JARVIS'],
        url: siteUrl,
        description: 'A browser-based AI and productivity ecosystem with conversational AI, browser-supported voice input and speech output, task planning, developer tools and creative workspaces.',
        applicationCategory: 'ProductivityApplication',
        applicationSubCategory: 'AI assistant, voice interaction and creative productivity tools',
        operatingSystem: 'Any device with a modern web browser',
        browserRequirements: 'JavaScript enabled; microphone and speech features depend on browser support and user permission. Some features require an account or supported third-party provider.',
        inLanguage: ['tr', 'en'],
                isAccessibleForFree: true,
        offers: {
          '@type': 'AggregateOffer',
          priceCurrency: 'TRY',
          lowPrice: 0,
          highPrice: 899,
          offerCount: 3,
          offers: [
            { '@type': 'Offer', name: 'Ücretsiz', price: 0, priceCurrency: 'TRY', url: siteUrl },
            { '@type': 'Offer', name: 'Pro', price: 299, priceCurrency: 'TRY', url: siteUrl, priceSpecification: { '@type': 'UnitPriceSpecification', price: 299, priceCurrency: 'TRY', billingDuration: 'P1M' } },
            { '@type': 'Offer', name: 'Takım', price: 899, priceCurrency: 'TRY', url: siteUrl, priceSpecification: { '@type': 'UnitPriceSpecification', price: 899, priceCurrency: 'TRY', billingDuration: 'P1M' } }
          ]
        },
        publisher: { '@id': siteUrl + '#organization' },
        featureList: [
          'AETHRION AI conversational assistant',
          'JARVIS Command Center (MARK II): single voice/text assistant with agenda, app launcher and screen tools',
          'Bring-your-own-key cloud models in JARVIS (OpenAI, NVIDIA NIM, OpenRouter, Groq, Google Gemini) raced alongside local Ollama; keys stay in the browser',
          'Offline local AI via Ollama, with one-command install from the phone remote',
          'Desktop agent for Windows 7/8/10/11 (32 and 64 bit), macOS, Linux and Pardus',
          'AETHRION Kumanda phone remote (Android and iPhone web app): QR pairing, voice and text commands executed on the paired PC',
          'Remote PC power controls plus Wake-on-LAN through an online local relay agent or a supported router WOL feature; hardware and network dependent',
          'Automatic device detection (mobile, tablet, desktop, OS version, 32/64-bit) with a light graphics mode for older Windows and low-end hardware',
          'AETHRION JARVIS task-assistant mode and task planning',
          'Browser-supported voice input using speech recognition where available',
          'Speech output using browser text-to-speech where available',
          'AI model catalogue and AETHRION API documentation',
          'AI modes including normal chat, deep-thinking, agent and coding modes where available',
          'Screen reading and screen-related assistant tools where enabled',
          'File analysis and presentation-related workflows where available',
          '3D Studio and creative project tools',
          'Code editor and developer resources',
          'Video tools',
          'Team collaboration interfaces and project workflows',
          'Developer Platform API key management and diagnostics where enabled',
          'Privacy-conscious sanitized security diagnostics where enabled',
          'Community features and learning resources',
          'Account and security controls'
        ]
      },
      {
        '@type': 'WebPage',
        '@id': siteUrl + 'aethrion-jarvis.html',
        url: siteUrl + 'aethrion-jarvis.html',
        name: 'AETHRION JARVIS — Voice AI and Task Planning',
        description: 'A browser-based voice interaction and task-planning interface. Speech features depend on browser support and user permission. This page does not enable desktop control, screen sharing or autonomous external actions.',
        inLanguage: ['tr', 'en'],
        isPartOf: { '@id': siteUrl + '#website' },
        about: { '@id': siteUrl + '#webapplication' }
      }
    ]
  };

  var script = document.createElement('script');
  script.type = 'application/ld+json';
  script.setAttribute('data-aethrion-jsonld', 'true');
  script.textContent = JSON.stringify(graph);
  (document.head || document.documentElement).appendChild(script);
})();
