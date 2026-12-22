"use client";

import { WordOfMouth, type WordOfMouthProps } from "@/components/ui/word-of-mouth";

const quotes = [
  {
    text: "I brought in my grandfather's bike in two bags. They called me on day three with a list and a price, and it was the price I paid. It rides like it is 1974.",
    name: "Hạnh Vũ",
    role: "Rides a blue Peugeot",
    about: { Price: "it was the price I paid", Repairs: "It rides like it is 1974" },
  },
  {
    text: "Flat tire, ten past six, already closed. Someone came back out and fixed it on the pavement.",
    name: "Jonas Keller",
    role: "Commutes from Altona",
    about: { People: "Someone came back out and fixed it on the pavement", Repairs: "fixed it on the pavement" },
  },
  {
    text: "They talked me out of the expensive wheels. Who does that?",
    name: "Rosa Lind",
    role: "Weekend rider",
    about: { Price: "They talked me out of the expensive wheels", People: "Who does that?" },
  },
  {
    text: "My daughter got to true her own wheel. It took an hour longer and she has not stopped talking about it.",
    name: "Minh Trần",
    role: "Father of two riders",
    about: { People: "My daughter got to true her own wheel" },
  },
  {
    text: "The winter check costs less than one tank of gas. New cables, clean chain, brakes that stop.",
    name: "Aino Saar",
    role: "Rides all year",
    about: { Price: "costs less than one tank of gas", Repairs: "New cables, clean chain, brakes that stop" },
  },
  {
    text: "Good coffee too. I am not sure it is legal to like a repair shop this much.",
    name: "Tomás Rey",
    role: "Lives next door",
    about: { People: "Good coffee too" },
  },
];

export default function WordOfMouthDemo(props: Partial<WordOfMouthProps>) {
  return (
    <div className="mx-auto max-w-6xl px-5 py-10 md:px-10 md:py-16">
      <WordOfMouth title="What riders say about the shop" quotes={quotes} {...props} />
    </div>
  );
}
