<?php
/**
 * Plugin Name:       ToeslagBuddy Rekenhulp
 * Plugin URI:        https://www.toeslagbuddy.nl/voor-organisaties/
 * Description:       Gratis rekenhulpen voor toeslagen op je website: een snelcheck voor alle toeslagen en een rekenhulp voor de netto kosten van kinderopvang.
 * Version:           1.0.0
 * Requires at least: 5.8
 * Requires PHP:      7.4
 * Author:            ToeslagBuddy
 * Author URI:        https://www.toeslagbuddy.nl/
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       toeslagbuddy-rekenhulp
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/** Tarief tussen € 1 en € 30 per uur, met punt als decimaalteken; anders leeg. */
function toeslagbuddy_tarief( $waarde ) {
	$getal = (float) str_replace( ',', '.', (string) $waarde );
	return ( $getal >= 1 && $getal <= 30 ) ? number_format( $getal, 2, '.', '' ) : '';
}

/** [toeslagbuddy] of [toeslagbuddy soort="kinderopvang" dagopvang="10,75" bso="9,50" tellen="nee"] */
function toeslagbuddy_rekenhulp( $attributen ) {
	$a = shortcode_atts(
		array(
			'soort'     => 'snelcheck',
			'dagopvang' => '',
			'bso'       => '',
			'hoogte'    => '',
			'tellen'    => 'ja',
		),
		is_array( $attributen ) ? $attributen : array(),
		'toeslagbuddy'
	);

	$opvang = 'kinderopvang' === $a['soort'];
	$vraag  = array( 'via' => 'wordpress' );
	if ( $opvang ) {
		foreach ( array( 'dagopvang', 'bso' ) as $naam ) {
			$tarief = toeslagbuddy_tarief( $a[ $naam ] );
			if ( '' !== $tarief ) {
				$vraag[ $naam ] = $tarief;
			}
		}
	}
	if ( 'nee' === $a['tellen'] ) {
		$vraag['tellen'] = 'nee';
	}

	$url    = 'https://www.toeslagbuddy.nl/widget/' . ( $opvang ? 'kinderopvang' : 'snelcheck' ) . '/';
	$url    = $url . '?' . http_build_query( $vraag, '', '&' );
	$titel  = $opvang ? 'Rekenhulp kinderopvangtoeslag van ToeslagBuddy' : 'Toeslagen-snelcheck van ToeslagBuddy';
	$hoogte = (int) $a['hoogte'];
	$hoogte = ( $hoogte >= 300 && $hoogte <= 2000 ) ? $hoogte : ( $opvang ? 820 : 640 );

	return sprintf(
		'<iframe src="%1$s" title="%2$s" width="100%%" height="%3$d" style="border:0;max-width:720px" loading="lazy"></iframe>',
		esc_url( $url ),
		esc_attr( $titel ),
		$hoogte
	);
}
add_shortcode( 'toeslagbuddy', 'toeslagbuddy_rekenhulp' );

/** Hetzelfde als blok in de editor. */
function toeslagbuddy_blok() {
	wp_register_script(
		'toeslagbuddy-blok',
		plugins_url( 'blok.js', __FILE__ ),
		array( 'wp-blocks', 'wp-element', 'wp-block-editor', 'wp-components' ),
		'1.0.0',
		true
	);
	register_block_type(
		'toeslagbuddy/rekenhulp',
		array(
			'api_version'     => 2,
			'editor_script'   => 'toeslagbuddy-blok',
			'render_callback' => 'toeslagbuddy_rekenhulp',
			'attributes'      => array(
				'soort'     => array( 'type' => 'string', 'default' => 'snelcheck' ),
				'dagopvang' => array( 'type' => 'string', 'default' => '' ),
				'bso'       => array( 'type' => 'string', 'default' => '' ),
				'tellen'    => array( 'type' => 'string', 'default' => 'ja' ),
			),
		)
	);
}
add_action( 'init', 'toeslagbuddy_blok' );
