import { useMemo } from "react";

const avatarColors = [
    "#FFD1BC",
    "#B9DDFF",
    "#C5E8C7",
    "#DFCBFF",
    "#FFC5DB",
    "#FFF0B3",
    "#BFE7E7",
    "#D9DCE2"
];

function createAvatar(color, index) {

    const canvas = document.createElement("canvas");
    canvas.width = 200;
    canvas.height = 200;

    const ctx = canvas.getContext("2d");

    function circle(x, y, radius, fill) {
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
    }

    // Background
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 200, 200);

    // Antenna
    ctx.strokeStyle = "#333333";
    ctx.lineWidth = 5;

    ctx.beginPath();
    ctx.moveTo(100, 65);
    ctx.lineTo(115, 30);
    ctx.lineTo(145, 38);
    ctx.stroke();

    circle(148, 38, 10, "#ffffff");

    // Ears
    circle(40, 95, 18, "#ffffff");
    circle(160, 95, 18, "#ffffff");

    // Body
    circle(100, 180, 55, "#ffffff");

    // Face
    ctx.beginPath();
    ctx.ellipse(100, 110, 67, 50, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();

    // Eyes
    circle(75, 105, 8, "#ff4500");
    circle(125, 105, 8, "#ff4500");

    // Smile
    ctx.beginPath();
    ctx.arc(100, 112, 25, 0.2, Math.PI - 0.2);
    ctx.strokeStyle = "#333333";
    ctx.lineWidth = 4;
    ctx.stroke();

    // Sunglasses
    if (index === 1 || index === 5) {
        ctx.fillStyle = "#222222";
        ctx.fillRect(58, 92, 35, 22);
        ctx.fillRect(107, 92, 35, 22);
        ctx.fillRect(93, 98, 14, 5);
    }

    // Hat
    if (index === 2 || index === 6) {
        ctx.fillStyle = "#333333";
        ctx.fillRect(65, 43, 70, 30);
        ctx.fillRect(45, 70, 110, 10);
    }

    // Bow tie
    if (index === 3 || index === 7) {
        ctx.fillStyle = "#ff4500";

        ctx.beginPath();
        ctx.moveTo(100, 172);
        ctx.lineTo(75, 158);
        ctx.lineTo(75, 186);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(100, 172);
        ctx.lineTo(125, 158);
        ctx.lineTo(125, 186);
        ctx.closePath();
        ctx.fill();
    }

    return canvas.toDataURL("image/jpeg", 0.7);
}

export default function AvatarPicker({ selected, onSelect }) {

    const avatars = useMemo(() => {
        return avatarColors.map((color, index) =>
            createAvatar(color, index)
        );
    }, []);

    return (
        <div className="avatar-picker">

            {avatars.map((image, index) => (

                <button
                    type="button"
                    key={index}
                    className={`avatar-option ${
                        selected === image ? "selected" : ""
                    }`}
                    onClick={() => onSelect(image)}
                    aria-label={`Select avatar ${index + 1}`}
                    aria-pressed={selected === image}
                >

                    <img
                        src={image}
                        alt={`Avatar ${index + 1}`}
                    />

                    <span>
                        {selected === image
                            ? "Selected"
                            : `Avatar ${index + 1}`}
                    </span>

                </button>

            ))}

        </div>
    );
}