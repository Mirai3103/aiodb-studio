package main

import (
	"log"
)

func main() {
	err := newApp().Run()
	if err != nil {
		log.Fatal(err)
	}
}
