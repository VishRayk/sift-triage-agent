"""Draw the two fictional demo screenshots used by the samples.

  samples/attachments/basketbee-cart.png  : report #4, a cart screen from ANOTHER (fictional) app
  samples/attachments/chantago-cart.png   : the reporter's follow-up, a real ChantaGo cart screen

Run:  uv run --with pillow python scripts/make-sample-images.py
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parent.parent / "samples" / "attachments"
OUT.mkdir(parents=True, exist_ok=True)
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"


def font(size, bold=False):
    try:
        return ImageFont.truetype(BOLD if bold else FONT, size)
    except OSError:
        return ImageFont.load_default()


def phone(bg):
    img = Image.new("RGB", (540, 1080), bg)
    d = ImageDraw.Draw(img)
    d.text((24, 14), "9:41", fill="#111111", font=font(22, True))
    d.text((440, 14), "5G 82%", fill="#111111", font=font(20))
    return img, d


def basketbee():
    img, d = phone("#FFF8E1")
    d.rectangle([0, 52, 540, 150], fill="#111111")
    d.ellipse([24, 72, 84, 132], fill="#FFC107")
    d.text((36, 84), "B", fill="#111111", font=font(34, True))
    d.text((100, 78), "BasketBee", fill="#FFC107", font=font(40, True))
    d.text((24, 175), "My Cart (4)", fill="#111111", font=font(32, True))
    items = [("Organic Avocado (2 pc)", "₹ 349"), ("Greek Yogurt 400 g", "₹ 210"), ("Sourdough Loaf", "₹ 180"), ("Almond Milk 1 L", "₹ 299")]
    y = 240
    for name, price in items:
        d.rounded_rectangle([20, y, 520, y + 110], radius=18, fill="#FFFFFF", outline="#FFC107", width=3)
        d.text((40, y + 22), name, fill="#111111", font=font(26))
        d.text((40, y + 62), "Qty 1", fill="#666666", font=font(22))
        d.text((400, y + 40), price, fill="#111111", font=font(28, True))
        y += 130
    d.rounded_rectangle([20, 900, 520, 980], radius=40, fill="#111111")
    d.text((150, 920), "Checkout  ₹ 1,038", fill="#FFC107", font=font(30, True))
    for i, label in enumerate(["Shop", "Deals", "Cart", "Me"]):
        d.text((40 + i * 130, 1020), label, fill="#111111", font=font(22))
    img.save(OUT / "basketbee-cart.png")


def chantago():
    img, d = phone("#FFFFFF")
    d.rectangle([0, 52, 540, 150], fill="#1B7F4C")
    d.text((24, 76), "Chanta", fill="#FFFFFF", font=font(40, True))
    x = 24 + int(d.textlength("Chanta", font=font(40, True))) + 8
    d.rounded_rectangle([x, 74, x + 72, 128], radius=26, fill="#FFFFFF")
    d.text((x + 12, 78), "go", fill="#1B7F4C", font=font(38, True))
    d.text((24, 175), "Your Basket", fill="#1B7F4C", font=font(32, True))
    items = [("Kerala Matta rice 5 kg", "₹ 310", "1"), ("Coconut oil 1 L", "₹ 245", "1"), ("Nendran banana 1 kg", "₹ 140", "2"), ("Banana chips 200 g", "₹ 90", "1")]
    y = 240
    for name, price, qty in items:
        d.rounded_rectangle([20, y, 520, y + 110], radius=14, fill="#F3FAF6", outline="#1B7F4C", width=2)
        d.text((40, y + 22), name, fill="#111111", font=font(25))
        d.rounded_rectangle([40, y + 60, 150, y + 96], radius=18, fill="#1B7F4C")
        d.text((56, y + 62), f"−  {qty}  +", fill="#FFFFFF", font=font(22, True))
        d.text((400, y + 40), price, fill="#F2B705", font=font(28, True))
        y += 130
    d.text((40, 770), "Banana chips: removed on the website at 21:50,", fill="#B00020", font=font(20))
    d.text((40, 798), "still here in the app (reporter's note)", fill="#B00020", font=font(20))
    d.rounded_rectangle([20, 900, 520, 980], radius=40, fill="#1B7F4C")
    d.text((150, 920), "Proceed to pay", fill="#FFFFFF", font=font(30, True))
    for x, label in zip([14, 104, 236, 320, 430], ["Home", "Categories", "Cart", "Orders", "Account"]):
        d.text((x, 1020), label, fill="#1B7F4C" if label == "Cart" else "#555555", font=font(19))
    img.save(OUT / "chantago-cart.png")


if __name__ == "__main__":
    basketbee()
    chantago()
    print("wrote", sorted(p.name for p in OUT.glob("*.png")))
