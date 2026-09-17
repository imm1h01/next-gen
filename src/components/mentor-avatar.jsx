import Image from "next/image";

export default function MentorAvatar({
                                         mentor,
                                         className = "",
                                         alt,
                                     }) {
    const imageAlt =
        alt === undefined
            ? "Portret " + mentor.name
            : alt;

    const classes = [
        "mentor-avatar",
        className,
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <div
            className={classes}
            style={{
                "--mentor-accent": mentor.accent,
                "--mentor-mist": mentor.mist,
                "--mentor-focus":
                    mentor.focus ?? "50% 50%",
            }}
        >
            <Image
                src={mentor.image}
                alt={imageAlt}
                fill
                sizes="(max-width: 800px) 100vw, 34vw"
                className="mentor-avatar__photo"
            />
        </div>
    );
}