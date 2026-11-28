/**
 * The Google Fonts offered in the canvas editor. Loaded only on routes that render
 * the canvas (builder, public campaign viewer, dashboard bulk tool) instead of on
 * every page, so marketing pages don't wait on a 20-family stylesheet.
 * React 19 hoists these into <head>.
 */
const FONTS_HREF =
    'https://fonts.googleapis.com/css2?family=Bitter:wght@400;700&family=Inter:wght@400;700&family=Lato:wght@400;700&family=Libre+Baskerville:wght@400;700&family=Merriweather:wght@400;700&family=Merriweather+Sans:wght@400;700&family=Montserrat:wght@400;700&family=Noto+Sans:wght@400;700&family=Nunito+Sans:wght@400;700&family=Open+Sans:wght@400;700&family=Oswald:wght@400;700&family=PT+Sans:wght@400;700&family=Playfair+Display:wght@400;700&family=Poppins:wght@400;700&family=Raleway:wght@400;700&family=Roboto:wght@400;700&family=Rubik:wght@400;700&family=Source+Sans+Pro:wght@400;700&family=Source+Serif+Pro:wght@400;700&family=Work+Sans:wght@400;700&display=swap';

export default function CanvasFonts() {
    return (
        <>
            <link rel="preconnect" href="https://fonts.googleapis.com" />
            <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
            <link rel="stylesheet" href={FONTS_HREF} precedence="default" />
        </>
    );
}
