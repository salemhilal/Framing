!(() => {
    // Make the experience a little snappier on mobile by disabling
    // double tap (but not pinch to zoom)
    if (
        "addEventListener" in document &&
        typeof window.FastClick === "function"
    ) {
        document.addEventListener(
            "DOMContentLoaded",
            function() {
                window.FastClick.attach(document.body);
            },
            false
        );
    }

    const MAX_WIDTH = 1080;
    const MAX_HEIGHT = 1350;

    let currentImg = null;
    let currentBg = "#FFFFFF";
    let currentBorderWidth = 0;
    let currentPadding = 0;

    const fileUrlToData = file => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = event => {
                resolve(event.target.result);
            };
            reader.readAsDataURL(file);
        });
    };

    const dataUrlToImage = data => {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => {
                resolve(img);
            };
            img.src = data;
        });
    };

    const setActiveImage = img => {
        currentImg = img;
        return Promise.resolve(currentImg);
    };

    const getActiveImage = () => {
        return Promise.resolve(currentImg);
    };

    const paintImage = ctx => img => {
        // Short circuit if there's no image to draw
        if (!img) {
            return null;
        }

        // Get image's initial dimensions
        const width = img.width;
        const height = img.height;

        // Scale image based on whether it is more landscape than the canvas.
        // If it's wider and fatter, we need to scale the image by its width.
        // If it's taller and skinnier, we need to scale the image by its height.

        // Get the ratios of the image and the canvas:
        const imgRatio = width / height;
        const canvasRatio = MAX_WIDTH / MAX_HEIGHT;
        // Determine the scaling factor based on how the ratios compare:
        const scale =
            imgRatio > canvasRatio ? MAX_WIDTH / width : MAX_HEIGHT / height;
        // Calculate new dimentions
        let scaledWidth = width * scale;
        let scaledHeight = height * scale;

        // Calculate centering for the image
        let topMargin = (MAX_HEIGHT - scaledHeight) / 2;
        let leftMargin = (MAX_WIDTH - scaledWidth) / 2;

        // If we have padding, adjust the image by that padding amount
        if (currentPadding > 0) {
            leftMargin += currentPadding;
            topMargin += currentPadding;
            scaledWidth -= 2 * currentPadding;
            scaledHeight -= 2 * currentPadding;
        }

        // If we have a border, draw a rectangle and then scale down the image
        // by the border width.
        if (currentBorderWidth > 0) {
            ctx.fillStyle = currentBg === "#000000" ? "#FFFFFF" : "#000000";
            ctx.fillRect(leftMargin, topMargin, scaledWidth, scaledHeight);
            leftMargin += currentBorderWidth;
            topMargin += currentBorderWidth;
            scaledWidth -= 2 * currentBorderWidth;
            scaledHeight -= 2 * currentBorderWidth;
        }

        // Bob Ross that shit
        ctx.drawImage(img, leftMargin, topMargin, scaledWidth, scaledHeight);

        return img;
    };

    const redrawCurrentImage = ctx => {
        redrawBackground(ctx);
        getActiveImage().then(paintImage(ctx));
    };

    const saveAsImage = canvas => {
        // insert image into overlay
        const src = canvas.toDataURL("image/png");

        const img = document.getElementById("rendered-image");
        img.src = src;
        console.log("Saved image", img);
        return Promise.resolve(img);
    };

    const toggleCurrentBg = () => {
        currentBg = currentBg === "#000000" ? "#FFFFFF" : "#000000";
    };

    const setBorderWidth = width => {
        console.log("Setting border width to:", width);
        currentBorderWidth = parseInt(width, 10) || 0;
    };

    const setBorderPadding = padding => {
        currentPadding = parseInt(padding, 10) || 0;
    };

    const redrawBackground = ctx => {
        ctx.fillStyle = currentBg;
        ctx.fillRect(0, 0, MAX_WIDTH, MAX_HEIGHT);
    };

    const renderGradient = ctx => {
        const gradient = ctx.createLinearGradient(0, 0, 0, MAX_HEIGHT - 300);
        gradient.addColorStop(0, "#252525");
        gradient.addColorStop(1, "#ff725c");

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, MAX_WIDTH, MAX_HEIGHT);
    };

    const showSaveOverlay = () => {
        // show overlay
        console.log("showSaveOverlay");

        document.getElementById("overlay").classList.remove("hide");
    };

    const handleImageFinder = ctx => event => {
        fileUrlToData(event.target.files[0])
            .then(dataUrlToImage)
            .then(setActiveImage)
            .then(paintImage(ctx));
    };

    const handleImageSave = canvas => event => {
        console.log("handle image save");
        // disable save image button
        // show spinner
        saveAsImage(canvas).then(showSaveOverlay);
    };

    const handleOverlayClose = event => {
        document.getElementById("overlay").classList.add("hide");
    };

    const handleToggleBg = ctx => event => {
        // TODO: Make these constants. or better yet, add a color picker.
        toggleCurrentBg();
        redrawCurrentImage(ctx);
    };

    const handleBorderWidthChange = ctx => event => {
        setBorderWidth(event.target.valueAsNumber);
        redrawCurrentImage(ctx);
    };

    const handleBorderPaddingChange = ctx => event => {
        setBorderPadding(event.target.valueAsNumber);
        redrawCurrentImage(ctx);
    };

    const setup = () => {
        const canvas = document.getElementById("canvas");
        const ctx = canvas.getContext("2d");

        // Scale the canvas to take advantage of the device's pixel density
        const scale = window.devicePixelRatio;
        canvas.width = MAX_WIDTH * scale;
        canvas.height = MAX_HEIGHT * scale;
        ctx.scale(scale, scale);

        // Draw initial background
        renderGradient(ctx);

        // Bind handlers
        document.getElementById("image-select").addEventListener("change", handleImageFinder(ctx), false);

        document.getElementById("save").addEventListener("click", handleImageSave(canvas));

        document.getElementById("overlay").addEventListener("click", handleOverlayClose);

        document.getElementById("toggle-bg").addEventListener("click", handleToggleBg(ctx));

        // Bind the same handler to both the number and slider inputs,
        // since changing either should do the same thing (and it's kinda neat
        // that this even works, honestly)
        [...document.querySelectorAll("[data-border-width]")].map(input => {
            input.addEventListener("change", handleBorderWidthChange(ctx));
        });

        [...document.querySelectorAll("[data-border-padding]")].map(input => {
            input.addEventListener("change", handleBorderPaddingChange(ctx));
        });
    };

    setup();
})();

/**
 * TODO:
 * - [X] Allow for borders around the image
 * - [ ] Setters and getters for the state (img, bg, border)
 * - [ ] Service workers for rendering the image? maybe? i have no idea
 * - [ ] Make it possible to set the background color
 * - [ ] Make it possible to adjust the margin
 * - [ ] Make it possible to change the background color without wiping the image
 * - [ ] Style the buttons
 * - [ ] Add a background color picker
 * - [ ] Add an X button to close the overlay
 * - [ ] Add a loader for saving the image
 *
 * - [x] Make it possible to save the image
 */
