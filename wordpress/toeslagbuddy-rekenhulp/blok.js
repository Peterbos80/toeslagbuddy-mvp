// Blok 'ToeslagBuddy rekenhulp' in de WordPress-editor. De weergave komt van de server (PHP).
( function ( blocks, element, editor, components ) {
	var el = element.createElement;
	blocks.registerBlockType( 'toeslagbuddy/rekenhulp', {
		apiVersion: 2,
		title: 'ToeslagBuddy rekenhulp',
		description: 'Gratis rekenhulp voor toeslagen of kinderopvang.',
		icon: 'calculator',
		category: 'embed',
		keywords: [ 'toeslagen', 'kinderopvang', 'rekentool' ],
		attributes: {
			soort: { type: 'string', default: 'snelcheck' },
			dagopvang: { type: 'string', default: '' },
			bso: { type: 'string', default: '' },
			tellen: { type: 'string', default: 'ja' },
		},
		edit: function ( props ) {
			var a = props.attributes, opvang = a.soort === 'kinderopvang';
			var tekst = function ( naam, label ) {
				return el( components.TextControl, { label: label, value: a[ naam ], onChange: function ( w ) { var n = {}; n[ naam ] = w; props.setAttributes( n ); } } );
			};
			return el( 'div', editor.useBlockProps(),
				el( components.Placeholder, { icon: 'calculator', label: 'ToeslagBuddy rekenhulp', instructions: 'Bezoekers zien hier de rekenhulp. Kies welke je wilt gebruiken.' },
					el( components.SelectControl, {
						label: 'Rekenhulp', value: a.soort,
						options: [ { label: 'Snelcheck voor alle toeslagen', value: 'snelcheck' }, { label: 'Netto kosten van kinderopvang', value: 'kinderopvang' } ],
						onChange: function ( w ) { props.setAttributes( { soort: w } ); },
					} ),
					opvang ? tekst( 'dagopvang', 'Uurtarief dagopvang (€)' ) : null,
					opvang ? tekst( 'bso', 'Uurtarief buitenschoolse opvang (€)' ) : null
				)
			);
		},
		save: function () { return null; },
	} );
} )( window.wp.blocks, window.wp.element, window.wp.blockEditor, window.wp.components );
