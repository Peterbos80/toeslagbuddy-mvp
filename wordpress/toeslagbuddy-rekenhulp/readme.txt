=== ToeslagBuddy Rekenhulp ===
Contributors: toeslagbuddy
Tags: toeslagen, kinderopvangtoeslag, rekentool, zorgtoeslag, huurtoeslag
Requires at least: 5.8
Tested up to: 6.5
Requires PHP: 7.4
Stable tag: 1.0.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Gratis rekenhulpen voor toeslagen op je website, met de officiële bedragen. Zonder account en zonder cookies.

== Description ==

Laat bezoekers op je eigen website uitrekenen waar ze recht op hebben.

* **Snelcheck voor alle toeslagen**: voor gemeenten, woningcorporaties, scholen en werkgevers.
* **Netto kosten van kinderopvang**: voor kinderopvang, met jullie eigen uurtarief.

Voeg het blok "ToeslagBuddy rekenhulp" toe, of gebruik een shortcode:

`[toeslagbuddy]`
`[toeslagbuddy soort="kinderopvang" dagopvang="10,75" bso="9,50"]`

De bedragen komen van de Rijksoverheid en worden vanzelf bijgewerkt. De uitkomst is een indicatie.

== External services ==

This plugin shows a calculator from https://www.toeslagbuddy.nl in an iframe. The visitor's browser connects to that website when the calculator is shown.

Everything a visitor fills in stays on their own device and is never sent. ToeslagBuddy counts how often the calculator is opened and used per website, using only the domain name of your website, in a database at Supabase (Frankfurt). No cookies, nothing about the visitor. Turn this off with `tellen="nee"`.

The calculator shows a link to ToeslagBuddy at the bottom. ToeslagBuddy is a private initiative and earns money with partner links on its own website, not in the calculator.

* Privacy: https://www.toeslagbuddy.nl/privacy/
* Terms: https://www.toeslagbuddy.nl/disclaimer/

== Installation ==

1. Upload the zip file at Plugins, New plugin, Upload plugin, and activate it.
2. Open a page and add the block "ToeslagBuddy rekenhulp".

== Frequently Asked Questions ==

= Kost het iets? =
Nee.

= Kan ik ons eigen uurtarief invullen? =
Ja, bij de rekenhulp voor kinderopvang.

= Is dit van de overheid? =
Nee. ToeslagBuddy is een particulier initiatief. Dienst Toeslagen beslist over je toeslag.

== Changelog ==

= 1.0.0 =
* Eerste versie.
