"use client";

import * as React from "react";

import { GettingWarmer, type GettingWarmerProps } from "@/components/ui/getting-warmer";

const recipes = `Chicken noodle soup|45|chicken, noodles, one pot, cozy
Tomato soup and toast|30|tomatoes, bread, vegetarian, cozy
Eggs on toast|10|eggs, bread, vegetarian
Sticky pork noodles|25|pork, noodles, spicy
Black bean tacos|20|beans, bread, fresh, spicy, vegan, vegetarian
Beef chili|70|beef, beans, spicy, one pot, for a crowd
Mac and cheese|35|pasta, cheese, creamy, oven, vegetarian
Lemon roast chicken|80|chicken, potatoes, oven, for a crowd
Baked cod and potatoes|45|fish, potatoes, oven, light
Ratatouille|60|tomatoes, oven, light, vegan, vegetarian
Pork dumplings|60|pork, crispy, for a crowd
Crispy tofu and greens|25|tofu, rice, crispy, light, vegan, vegetarian
Coconut chicken curry|40|chicken, rice, coconut, spicy, one pot
Margherita pizza|40|bread, tomatoes, cheese, oven, vegetarian
Chicken satay bowls|35|chicken, rice, peanut, spicy
Shrimp fried rice|20|shrimp, rice, eggs
Potato leek soup|45|potatoes, creamy, vegetarian, one pot, cozy
Weeknight bolognese|50|beef, pasta, tomatoes, one pot
Tofu pad thai|30|tofu, noodles, peanut, eggs, vegetarian
Crispy chicken wraps|25|chicken, bread, crispy
Shakshuka|25|eggs, tomatoes, spicy, vegetarian, one pot
Miso salmon|20|fish, rice, light
Shrimp linguine|20|shrimp, pasta, fresh
Soba salad|20|noodles, light, good cold, vegan, vegetarian
Smash burgers|20|beef, bread, cheese
Chickpea curry|30|chickpeas, coconut, rice, spicy, vegan, vegetarian, one pot
Chicken and leek pie|75|chicken, oven, cozy, for a crowd
Spinach lasagna|90|spinach, pasta, cheese, oven, vegetarian, for a crowd
Pesto pasta|15|pasta, cheese, fresh, vegetarian
Fish tacos|30|fish, bread, fresh, spicy
Greek salad|15|tomatoes, cheese, fresh, light, vegetarian
Cottage pie|85|beef, potatoes, oven, cozy, for a crowd
Red lentil dal|35|lentils, rice, spicy, vegan, vegetarian, one pot
Thai basil chicken|20|chicken, rice, spicy
Mushroom risotto|45|mushrooms, rice, creamy, vegetarian, one pot
Spanish omelet|35|eggs, potatoes, good cold, vegetarian
Carbonara|20|pork, pasta, eggs, creamy
Falafel plate|45|chickpeas, bread, crispy, fresh, vegan, vegetarian
Beef and broccoli|25|beef, rice
Pumpkin soup|40|squash, creamy, vegan, vegetarian, one pot, cozy`
  .split("\n")
  .map((line) => {
    const [title, minutes, tags] = line.split("|");
    return { id: title, title, note: `${minutes} min`, tags: [...tags.split(", "), ...(Number(minutes) <= 30 ? ["quick"] : [])] };
  });

export default function GettingWarmerDemo(props: Partial<GettingWarmerProps>) {
  const [tonight, setTonight] = React.useState("");
  return (
    <div className="grid min-h-svh grid-cols-[minmax(0,1fr)] place-items-center p-6">
      <div className="w-full max-w-xl">
        <GettingWarmer items={recipes} label="What is for dinner?" placeholder="Chicken, quick, one pot" defaultValue="something with chicken" onPick={(item) => setTonight(item.title)} {...props} />
        <p role="status" className="mt-2 h-6 text-sm text-muted-foreground">
          {tonight && `Tonight: ${tonight}.`}
        </p>
      </div>
    </div>
  );
}
