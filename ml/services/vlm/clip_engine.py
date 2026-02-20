import torch
import open_clip
import cv2
from PIL import Image


class CLIPEventEngine:
    """
    """

    def __init__(self, prompts=None, device="cpu"):
        if prompts is None:
            prompts = [
                "a traffic accident",
                "a car crash",
                "a road collision",
                "a vehicle collision",
                "a car accident on the road",
                "a serious road accident",
                "a wrecked car after a crash",

                "damaged cars after a crash",
                "cars smashed together",
                "a car with a crushed front",
                "broken car parts on the road",
                "a car spinning out of control",
                "a car rolled over on the road",
                "an overturned car",
                "a car flipped upside down",
                "a truck accident on the road",
                "a motorcycle crash",


                "a near miss between vehicles",
                "a car swerving dangerously",
                "dangerous driving on the road",
                "a car losing control",
                "hard braking on the road",
                "a sudden stop of a car",


                "a person falling down",
                "a worker falling to the ground",
                "a person lying on the floor",
                "a person collapsed on the ground",
                "a person slipping and falling",
                "a fall accident",

                "a falling object",
                "an object falling down",
                "a dropped load",
                "a falling cargo",
                "a load falling from a crane",
                "a pallet falling",
                "a heavy object falling",

                "a vehicle falling off",
                "a truck tipping over",
                "a forklift tipping over",
                "a forklift falling over",
                "an excavator tipping over",
                "construction equipment tipping over",
                "a crane accident",

                "an industrial accident",
                "a dangerous industrial situation",
                "a safety incident at a factory",
                "a worker in danger",
                "unsafe behavior at an industrial site",
                "a worker too close to heavy machinery",
                "a person in a restricted area",
                "a worker entering a dangerous zone",
                "a person near a moving machine",


                "people fighting",
                "a physical fight",
                "a violent fight between people",
                "aggressive physical conflict",
                "a person punching another person",
                "a person kicking another person",
                "a brawl",
                "people attacking each other",
                "a person grabbing another person",
                "a person pushing another person",
                "a chase between people",

                "a fire burning",
                "a visible fire flame",
                "open flames",
                "a large fire",
                "a small fire starting",
                "a fire spreading",
                "a fire in a building",
                "a fire outdoors",
                "a fire at night",
                "bright flames in a dark scene",
                "orange flames and smoke",
                "a fire with thick smoke",
                "a growing fire",
                "an uncontrolled fire",

                "an industrial fire",
                "a factory fire",
                "a fire in a warehouse",
                "a fire at an industrial site",
                "machinery on fire",
                "equipment catching fire",
                "a conveyor belt on fire",
                "a machine burning",
                "a fire near heavy machinery",
                "a fire in a workshop",
                "a fire in a production facility",
                "a fire in a construction area",
                "sparks and fire from machinery",

                "thick smoke",
                "black smoke rising",
                "white smoke in the air",
                "heavy smoke indoors",
                "smoke filling a room",
                "smoke coming from machinery",
                "smoke coming from a vehicle",
                "a smoking engine",
                "a machine emitting smoke",
                "a burning object producing smoke",
                "dense smoke cloud",

            ]

        self.device = device
        self.prompts = prompts

        self.model, _, self.preprocess = open_clip.create_model_and_transforms(
            "ViT-B-32", pretrained="openai"
        )
        self.model.to(device)

        self.tokenizer = open_clip.get_tokenizer("ViT-B-32")

        with torch.no_grad():
            tokens = self.tokenizer(prompts).to(device)
            self.text_features = self.model.encode_text(tokens)
            self.text_features /= self.text_features.norm(dim=-1, keepdim=True)

    def process(self, camera_id, timestamp, frame):
        img = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        img = self.preprocess(Image.fromarray(img)).unsqueeze(0).to(self.device)

        with torch.no_grad():
            image_features = self.model.encode_image(img)
            image_features /= image_features.norm(dim=-1, keepdim=True)

            similarity = (image_features @ self.text_features.T).cpu().numpy()[0]

        events = []
        for score, prompt in zip(similarity, self.prompts):
            if score > 0.3: 
                events.append(
                    {
                        "camera_id": camera_id,
                        "timestamp": timestamp,
                        "event_type": f"clip:{prompt}",
                        "confidence": float(score),
                    }
                )

        return events