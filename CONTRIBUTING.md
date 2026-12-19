# Contributing

Start with a GitHub issue using a bundled example. Include the version, browser, operating system, steps, expected result and what happened. Describe which example you used and the view or button involved. A text report is enough.

Issues and pull requests are public. Leave out client material, local paths, credentials, private renders, decision files and chat history. Report security concerns privately through GitHub’s private vulnerability reporting feature if available. Keep sensitive details out of public issues.

For a change, use Node.js 22 or newer. Edit the HTML templates, CSS and JavaScript in src. Run `npm run build`, then `npm test`. Include the regenerated HTML with the change. Avoid external resources or telemetry. Submit only material you have permission to contribute.

## Check the result

1. Open index.html from the folder, inspect the three views and switch the rig chart through all three angles.
2. Download Frame Check from the page. Move the HTML alone to an empty folder and open it offline. Both examples should load.
3. Choose a frame, save text, then include crops. Inspect the ZIP for exactly brief.txt, A.png and B.png. Check the mapping against the separate decision JSON.
4. Try two differently sized images. The existing decision should survive the error. Reload to start over.
5. Check keyboard navigation and a narrow window. Include the tested browser and limitations in the pull request.
